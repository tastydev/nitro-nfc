package com.margelo.nitro.nitronfc

import android.nfc.Tag
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

/**
 * A reader-mode session. [ReaderModeController] arms Android reader mode for it while the app is in
 * the foreground; this object owns the options, the listeners and the tags it delivered.
 *
 * State changes and listener calls happen on the main thread, which is also the JavaScript thread.
 */
@Keep
@DoNotStrip
class HybridNfcReaderSession internal constructor(private val options: NfcReaderSessionOptions) : HybridNfcReaderSessionSpec() {
  @Volatile
  private var state = ReaderSessionState.IDLE
  private val tagListeners = ListenerSet<Callback<(tag: HybridNfcTagSpec) -> Unit>>()
  private val invalidatedListeners = ListenerSet<Callback<(reason: NfcSessionInvalidationReason, message: String) -> Unit>>()
  private val recentTags = ArrayDeque<HybridNfcTag>()
  private val mainHandler = Handler(Looper.getMainLooper())

  internal val readerFlags: Int = options.toReaderFlags()
  internal val readerExtras: Bundle by lazy { options.toReaderExtras() }

  override val isActive: Boolean
    get() = state == ReaderSessionState.ACTIVE

  override fun start(): Promise<Unit> {
    when (state) {
      ReaderSessionState.ACTIVE -> return ReaderModeController.start(this)
      ReaderSessionState.STOPPED ->
        return Promise.rejected(NfcException(NfcErrorCode.SESSION_INVALIDATED, "This session has stopped. Create a new one to read again."))
      ReaderSessionState.IDLE -> Unit
    }
    try {
      requireReady()
      val armed = ReaderModeController.start(this)
      state = ReaderSessionState.ACTIVE
      return armed
    } catch (error: NfcException) {
      return Promise.rejected(error)
    }
  }

  override fun stop(errorMessage: String?) {
    val wasActive = state == ReaderSessionState.ACTIVE
    state = ReaderSessionState.STOPPED
    if (wasActive) ReaderModeController.stop(this)
    releaseTags()
  }

  override fun restartPolling() {
    // Reader mode polls continuously on Android.
  }

  override fun setAlertMessage(message: String) {
    // Android shows no scanning sheet.
  }

  override fun addOnTagDiscoveredListener(listener: Callback<(tag: HybridNfcTagSpec) -> Unit>): ListenerSubscription {
    return tagListeners.add(listener)
  }

  override fun addOnInvalidatedListener(
    listener: Callback<(reason: NfcSessionInvalidationReason, message: String) -> Unit>,
  ): ListenerSubscription {
    return invalidatedListeners.add(listener)
  }

  /** Called by the reader callback on an NFC binder thread. */
  internal fun onTagDiscovered(tag: Tag) {
    mainHandler.post { deliver(tag) }
  }

  /** Ends the session without [stop], such as when the Activity finishes. Main thread only. */
  internal fun invalidate(reason: NfcSessionInvalidationReason, message: String) {
    if (state != ReaderSessionState.ACTIVE) return
    state = ReaderSessionState.STOPPED
    releaseTags()
    for (listener in invalidatedListeners.snapshot) listener.callAndForget(reason, message)
  }

  private fun deliver(tag: Tag) {
    if (state != ReaderSessionState.ACTIVE) return
    val hybridTag = HybridNfcTag(tag) { state == ReaderSessionState.ACTIVE }
    options.requiredTechnology?.let { if (it !in hybridTag.technologies) return }
    recentTags.addLast(hybridTag)
    while (recentTags.size > MAX_RECENT_TAGS) recentTags.removeFirst()
    for (listener in tagListeners.snapshot) listener.callAndForget(hybridTag)
  }

  private fun releaseTags() {
    for (tag in recentTags) tag.releaseConnection()
    recentTags.clear()
  }

  private fun requireReady() {
    val adapter = AndroidHost.context.applicationContext.nfcAdapter
      ?: throw NfcException(NfcErrorCode.NOT_SUPPORTED, "This device has no NFC.")
    if (!adapter.isEnabled) throw NfcException(NfcErrorCode.NOT_ENABLED, "NFC is turned off. Ask the user to turn it on with Nfc.openSettings().")
    if (options.technologies.isEmpty()) throw NfcException(NfcErrorCode.INVALID_ARGUMENT, "technologies must name at least one technology to poll.")
    // Validates the presence check delay before reader mode needs it.
    readerExtras
  }

  companion object : HybridNfcReaderSessionSpec.Companion {
    /** Older tags are out of range anyway; their I/O still rejects once the session stops. */
    private const val MAX_RECENT_TAGS = 8
  }
}
