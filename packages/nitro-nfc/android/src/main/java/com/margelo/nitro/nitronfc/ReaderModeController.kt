package com.margelo.nitro.nitronfc

import android.app.Activity
import android.nfc.NfcAdapter
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

/**
 * Keeps Android reader mode armed for the one active [HybridNfcReaderSession]:
 * - armed on resume and disarmed on pause, as `enableReaderMode` requires a resumed Activity;
 * - moved to each new Activity, since the JavaScript runtime outlives Activity recreation;
 * - disarmed when NFC turns off and re-armed when it is turned back on;
 * - stopped when the runtime that started the session closes.
 *
 * Runs on the main thread. The reader callback runs on an NFC binder thread and only reads
 * [activeSession].
 */
internal object ReaderModeController : ActivityAttachment, DefaultLifecycleObserver, AutoCloseable {
  @Volatile
  private var activeSession: HybridNfcReaderSession? = null
  private var observedActivity: FragmentActivity? = null
  private var armedActivity: Activity? = null
  private var pendingStart: Promise<Unit>? = null
  private var removeAdapterListener: (() -> Unit)? = null

  private val readerCallback = NfcAdapter.ReaderCallback { tag -> activeSession?.onTagDiscovered(tag) }

  /**
   * Makes [session] the active session. Resolves once reader mode is armed, which is immediately
   * when the Activity is resumed. Throws [NfcException] when another session is active.
   */
  fun start(session: HybridNfcReaderSession): Promise<Unit> {
    val current = activeSession
    if (current === session) return awaitArmed()
    if (current != null) {
      throw NfcException(NfcErrorCode.SESSION_ACTIVE, "Another reader session is active. Stop it before starting a new one.")
    }
    val activity = try {
      AndroidHost.activity
    } catch (error: IllegalStateException) {
      throw NfcException(NfcErrorCode.NOT_SUPPORTED, "The app has no Activity to read NFC tags in.", error)
    }
    // The steps that can throw come before any state changes. A closing runtime runs no React
    // cleanups, so close() stops its session; registering throws while the runtime closes.
    RuntimeResources.register(this)
    if (removeAdapterListener == null) {
      removeAdapterListener = AdapterStateReceiver.addInternalListener { state -> onAdapterStateChanged(state) }
    }
    activeSession = session
    // The registry is cleared when the JavaScript session restarts, so register on every start.
    AndroidHost.register(this)
    // Adding the observer to a resumed Activity calls onResume right away, which arms reader mode.
    observe(activity)
    return awaitArmed()
  }

  private fun awaitArmed(): Promise<Unit> {
    if (armedActivity != null) return Promise.resolved(Unit)
    return pendingStart ?: Promise<Unit>().also { pendingStart = it }
  }

  fun stop(session: HybridNfcReaderSession) {
    if (activeSession !== session) return
    activeSession = null
    disarm()
    observedActivity?.lifecycle?.removeObserver(this)
    observedActivity = null
    removeAdapterListener?.invoke()
    removeAdapterListener = null
    pendingStart?.reject(NfcException(NfcErrorCode.SESSION_INVALIDATED, "The session stopped before reader mode was armed."))
    pendingStart = null
  }

  /** Stops the session of the closing runtime, so the next runtime can start one. */
  override fun close() {
    val session = activeSession ?: return
    // Nothing awaits the start anymore, and rejecting it would call into the closed runtime.
    pendingStart = null
    stop(session)
    // Releases the session's tag connections.
    session.stop(null)
  }

  override fun onResume(owner: LifecycleOwner) {
    val activity = owner as? Activity ?: return
    arm(activity)
  }

  override fun onPause(owner: LifecycleOwner) {
    disarm()
  }

  override fun onActivityAttached(activity: FragmentActivity) {
    if (activeSession != null) observe(activity)
  }

  override fun onActivityDetached() {
    val activity = observedActivity
    disarm()
    activity?.lifecycle?.removeObserver(this)
    observedActivity = null
    val session = activeSession ?: return
    // NitroActivity closes the runtime before it detaches a finished Activity, which empties the
    // attachment registry, so close() stops the session there. This covers hosts that detach first.
    if (activity != null && activity.isFinishing && !activity.isChangingConfigurations) {
      session.invalidate(NfcSessionInvalidationReason.SYSTEMERROR, "The app's Activity finished.")
      stop(session)
    }
  }

  private fun observe(activity: FragmentActivity) {
    if (observedActivity === activity) return
    observedActivity?.lifecycle?.removeObserver(this)
    observedActivity = activity
    activity.lifecycle.addObserver(this)
  }

  private fun arm(activity: Activity) {
    val session = activeSession ?: return
    val adapter = activity.nfcAdapter ?: return
    // With NFC off, onAdapterStateChanged arms once it is back on.
    if (!adapter.isEnabled) return
    try {
      adapter.enableReaderMode(activity, readerCallback, session.readerFlags, session.readerExtras)
    } catch (error: RuntimeException) {
      // The NFC service died and Android rethrew its RemoteException. Android stored the flags before
      // the call failed, so clear them; the ON broadcast of the restarted service, or the next resume,
      // arms again, and start() waits until then. This runs in onResume and onReceive, where a throw
      // would crash the app.
      disableReaderMode(activity)
      return
    }
    armedActivity = activity
    pendingStart?.resolve(Unit)
    pendingStart = null
  }

  private fun disarm() {
    val activity = armedActivity ?: return
    armedActivity = null
    disableReaderMode(activity)
  }

  private fun disableReaderMode(activity: Activity) {
    try {
      activity.nfcAdapter?.disableReaderMode(activity)
    } catch (error: RuntimeException) {
      // The Activity is already gone (IllegalStateException), or the NFC service died and Android
      // rethrew its RemoteException. Either ends reader mode, and Android clears the Activity's flags
      // before the call fails. This also runs from close() while the runtime closes, where a throw
      // would skip the remaining resources.
    }
  }

  private fun onAdapterStateChanged(state: NfcAdapterState) {
    val activity = observedActivity ?: return
    when (state) {
      NfcAdapterState.ON -> if (activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) arm(activity)
      // Android keeps the reader-mode flags of the Activity while NFC is off and applies them again
      // at its next resume, so disable reader mode rather than only forgetting it.
      NfcAdapterState.OFF -> disarm()
      else -> Unit
    }
  }
}
