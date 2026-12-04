package com.margelo.nitro.nitronfc

import android.app.Activity
import android.nfc.NfcAdapter
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost

/**
 * Keeps Android reader mode armed for the one active [HybridNfcReaderSession]:
 * - armed on resume and disarmed on pause, as `enableReaderMode` requires a resumed Activity;
 * - moved to each new Activity, since the JavaScript runtime outlives Activity recreation;
 * - re-armed when NFC is turned back on.
 *
 * Runs on the main thread. The reader callback runs on an NFC binder thread and only reads
 * [activeSession].
 */
internal object ReaderModeController : ActivityAttachment, DefaultLifecycleObserver {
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
    if (current != null && current !== session) {
      throw NfcException(NfcErrorCode.SESSION_ACTIVE, "Another reader session is active. Stop it before starting a new one.")
    }
    val activity = try {
      AndroidHost.activity
    } catch (error: IllegalStateException) {
      throw NfcException(NfcErrorCode.NOT_SUPPORTED, "The app has no Activity to read NFC tags in.", error)
    }
    activeSession = session
    // The registry is cleared when the JavaScript session restarts, so register on every start.
    AndroidHost.register(this)
    if (removeAdapterListener == null) {
      removeAdapterListener = AdapterStateReceiver.addInternalListener { state -> onAdapterStateChanged(state) }
    }
    // Adding the observer to a resumed Activity calls onResume right away, which arms reader mode.
    observe(activity)
    if (armedActivity != null) return Promise.resolved(Unit)
    val promise = Promise<Unit>()
    pendingStart = promise
    return promise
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
    adapter.enableReaderMode(activity, readerCallback, session.readerFlags, session.readerExtras)
    armedActivity = activity
    pendingStart?.resolve(Unit)
    pendingStart = null
  }

  private fun disarm() {
    val activity = armedActivity ?: return
    armedActivity = null
    try {
      activity.nfcAdapter?.disableReaderMode(activity)
    } catch (error: IllegalStateException) {
      // The Activity is already gone, which also ends reader mode.
    }
  }

  private fun onAdapterStateChanged(state: NfcAdapterState) {
    val activity = observedActivity ?: return
    when (state) {
      NfcAdapterState.ON -> if (activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) arm(activity)
      NfcAdapterState.OFF -> armedActivity = null
      else -> Unit
    }
  }
}
