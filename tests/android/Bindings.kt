package com.margelo.nitro.nitronfc

import android.content.Intent
import android.nfc.Tag
import android.os.Bundle
import com.margelo.nitro.core.*

class ApduResponse(val data: ArrayBuffer, val statusWord: Double)
object NfcIoExecutor
enum class NfcTechnology { NDEF, ISO_DEP }
object IoTimingRecorder {
  fun startCall(id: String?) = id
  fun <T> measure(tech: NfcTechnology, op: String, id: String?, work: () -> T) = work()
  fun <T> frame(work: () -> T) = work()
}
internal fun NfcException.Companion.fromPlatformError(error: Throwable, op: String) = error
class ListenerSubscription
class ListenerSet<T> {
  val snapshot = mutableListOf<T>()
  val isEmpty get() = snapshot.isEmpty()
  fun add(item: T): ListenerSubscription {
    snapshot.add(item)
    return ListenerSubscription()
  }
}
class NdefMessage { fun toNitro() = this }
class PlatformNdefEvent(val message: NdefMessage?, val tag: Tag) {
  companion object {
    fun fromIntent(intent: Intent?) = if (intent?.hasTag == true) PlatformNdefEvent(NdefMessage(), Tag()) else null
  }
}
interface HybridNfcTagSpec
class HybridNfcTag(val tag: Tag, val active: () -> Boolean) : HybridNfcTagSpec {
  val technologies = arrayOf(tag.technology)
  var releases = 0
  fun releaseConnection() { releases++ }
}
class NfcReaderSessionOptions(val requiredTechnology: NfcTechnology? = null) {
  fun toReaderFlags() = 0
  fun toReaderExtras() = Bundle()
  val technologies = NfcTechnology.entries
}
enum class NfcSessionInvalidationReason { SYSTEMERROR }
abstract class HybridNfcReaderSessionSpec {
  interface Companion
  abstract val isActive: Boolean
  abstract fun start(): Promise<Unit>
  abstract fun stop(errorMessage: String?)
  abstract fun restartPolling()
  abstract fun setAlertMessage(message: String)
  abstract fun addOnTagDiscoveredListener(listener: Callback<(HybridNfcTagSpec) -> Unit>): ListenerSubscription
  abstract fun addOnInvalidatedListener(listener: Callback<(NfcSessionInvalidationReason, String) -> Unit>): ListenerSubscription
}
enum class NfcAdapterState { ON, OFF, UNKNOWN }
object AdapterStateReceiver {
  fun addInternalListener(callback: (NfcAdapterState) -> Unit): () -> Unit = {}
}
