package com.margelo.nitro.nitronfc

import android.content.Intent
import android.nfc.tech.TagTechnology
import android.os.Build
import android.os.Bundle
import androidx.lifecycle.ViewModelStore
import com.margelo.nitro.core.*
import com.margelo.nitroui.runtime.NitroActivity

private class Radio : TagTechnology {
  var connected = false
  override fun connect() { connected = true }
  override fun close() { connected = false }
}

fun main() {
  val command = ApduFrame(0, 0xA4, 0, 0, null, 10)
  for (initialCorrection in listOf(false, true)) {
    val sent = mutableListOf<Pair<Int, Int>>()
    val replies = mutableListOf(byteArrayOf(1, 0x61, 4), byteArrayOf(0x6C, 2), byteArrayOf(2, 0x90.toByte(), 0))
    if (initialCorrection) replies.add(0, byteArrayOf(0x6C, 8))
    var checks = 0
    val answer = ApduExchange.send(command, { checks++ }) {
      sent.add((it[1].toInt() and 255) to it.last().toInt())
      replies.removeFirst()
    }
    check(checks == sent.size - 1)
    check(sent.takeLast(2) == listOf(0xC0 to 4, 0xC0 to 2))
    check(answer.data.bytes.contentEquals(byteArrayOf(1, 2)) && answer.statusWord == 0x9000.toDouble())
  }

  // Stop during each exchange that would normally cause another command.
  for (stopAfter in listOf(3, 2, 1)) {
    var active = true
    val radio = Radio()
    val connection = TagConnection { active }
    val io = TechnologyIo(radio, NfcTechnology.ISO_DEP, connection)
    io.connect().result!!.getOrThrow()
    val replies = listOf(byteArrayOf(0x6C, 8), byteArrayOf(0x61, 4), byteArrayOf(0x6C, 2), byteArrayOf(0x90.toByte(), 0))
    var sent = 0
    val result = io.run("sendApdu") {
      ApduExchange.send(command, io::requireConnected) {
        val reply = replies[sent++]
        if (sent == stopAfter) active = false
        reply
      }
    }.result!!
    check(sent == stopAfter) { "Stopped after $stopAfter APDUs but sent $sent" }
    check((result.exceptionOrNull() as? NfcException)?.errorCode == NfcErrorCode.SESSION_INVALIDATED)
  }

  val cancelled = HybridNfcReaderSession(NfcReaderSessionOptions())
  val first = cancelled.start()
  val second = cancelled.start()
  cancelled.stop(null)
  check(first.result!!.isFailure && second.result!!.isFailure)

  val activity = com.margelo.nitro.renderer.AndroidHost.activity
  val session = HybridNfcReaderSession(NfcReaderSessionOptions(NfcTechnology.ISO_DEP))
  val pending = session.start()
  check(pending.result == null && session.start() === pending)
  ReaderModeController.onResume(activity)
  check(pending.result!!.isSuccess)
  ReaderModeController.onPause(activity)
  val resumed = session.start()
  check(resumed.result == null && resumed === session.start())
  ReaderModeController.onResume(activity)
  check(resumed.result!!.isSuccess)
  var deliveries = 0
  session.addOnTagDiscoveredListener(Callback { deliveries++ })
  session.onTagDiscovered(android.nfc.Tag(NfcTechnology.NDEF))
  check(deliveries == 0)
  session.onTagDiscovered(android.nfc.Tag(NfcTechnology.ISO_DEP))
  check(deliveries == 1)
  check(session.start().result!!.isSuccess)
  session.stop(null)
  check(session.start().result!!.isFailure)

  val wrappers = mutableListOf<HybridNfcTag>()
  repeat(10) { BackgroundNdefDispatcher.addListener(Callback { _, tag -> wrappers.add(tag as HybridNfcTag) }) }
  BackgroundNdefDispatcher.handleNewIntent(Intent())
  check(wrappers.size == 10 && wrappers.distinct().size == 1)
  BackgroundNdefDispatcher.close()
  check(wrappers.first().releases == 1 && !wrappers.first().active())

  checkLaunchIntents()

  var active = true
  var fail = true
  val radio = Radio()
  var platformTimeout = 100
  val timeout = TimeoutTechnology({ platformTimeout }) { value ->
    check(!fail)
    platformTimeout = value
  }
  val io = TechnologyIo(radio, NfcTechnology.ISO_DEP, TagConnection { active }, timeout)
  check(io.setTimeout(250.0).result!!.isSuccess)
  check(io.connect().result!!.isFailure && !io.isConnected && !radio.connected)
  fail = false
  check(io.connect().result!!.isSuccess)
  platformTimeout = 100
  check(io.connect().result!!.isSuccess)
  check(platformTimeout == 250) { "Repeated connect left the platform timeout at $platformTimeout ms" }
  fail = true
  check(io.connect().result!!.isFailure && io.isConnected && radio.connected) {
    "Failed timeout reapplication must preserve an existing connection"
  }
  check(io.setTimeout(500.0).result!!.isFailure && io.timeoutMs == 250.0)

  var calls = 0
  fun batch(n: Int, bytes: Int) = io.transceiveMany(Array(n) { ArrayBuffer(ByteArray(bytes)) }, null) { _, data ->
    calls++
    active = false
    data
  }.result!!
  check(batch(257, 0).isFailure && batch(2, 524289).isFailure && calls == 0)
  check(batch(256, 4096).isFailure && calls == 1)
  println("Kotlin NFC regressions passed")
}

/** Only the intent that really launched the app may reach `Nfc.getLaunchMessage()`, not one Android replays. */
private fun checkLaunchIntents() {
  fun launch(intent: Intent, savedState: Bundle? = null, viewModels: ViewModelStore = ViewModelStore()): NitroActivity {
    val activity = NitroActivity(intent, viewModels)
    activity.performCreate(NitroNfcActivityInitializer, savedState)
    return activity
  }
  fun hasLaunchTag() = BackgroundNdefDispatcher.getLaunchMessage() != null && BackgroundNdefDispatcher.getLaunchTag() != null
  fun hasNoLaunchTag() = BackgroundNdefDispatcher.getLaunchMessage() == null && BackgroundNdefDispatcher.getLaunchTag() == null
  val fromHistory = Intent(flags = Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)

  val launched = launch(Intent())
  check(hasLaunchTag()) { "A tag that launches the app must be reported" }

  // A configuration change recreates the Activity with saved state but keeps the ViewModel.
  launch(launched.intent, Bundle(), launched.viewModels)
  check(hasLaunchTag()) { "A configuration change must keep an unread launch tag" }
  BackgroundNdefDispatcher.clearLaunch()
  launch(launched.intent, Bundle(), launched.viewModels)
  check(hasNoLaunchTag()) { "A configuration change must not report the launch tag again" }

  launch(launched.intent, Bundle())
  check(hasNoLaunchTag()) { "An Activity restored after process death must not report its old tag" }
  launch(fromHistory)
  check(hasNoLaunchTag()) { "A launch from Recents must not report the task's old tag" }

  launch(Intent())
  check(hasLaunchTag())
  launch(Intent(hasTag = false))
  check(hasNoLaunchTag()) { "An ordinary launch must not report the tag of an earlier Activity" }

  Build.VERSION.SDK_INT = 28
  launch(Intent())
  check(hasLaunchTag()) { "Android 9 must still report a tag that launches the app" }
  launch(fromHistory)
  check(hasNoLaunchTag()) { "Android 9 must still ignore a launch from Recents" }
  Build.VERSION.SDK_INT = 36
}
