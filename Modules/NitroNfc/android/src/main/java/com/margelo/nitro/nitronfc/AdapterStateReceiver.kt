package com.margelo.nitro.nitronfc

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.nfc.NfcAdapter
import androidx.core.content.ContextCompat
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

/**
 * Delivers `NfcAdapter.ACTION_ADAPTER_STATE_CHANGED` to JavaScript listeners and to
 * [ReaderModeController]. The receiver is registered on the application context only while it has
 * listeners. Runs on the main thread.
 */
internal object AdapterStateReceiver : BroadcastReceiver() {
  // Unregistering uses this context, so it also works while the runtime closes.
  private var registeredContext: Context? = null
  private val listeners = ListenerSet<Callback<(state: NfcAdapterState) -> Unit>> { updateRegistration() }
  private val internalListeners = ListenerSet<(NfcAdapterState) -> Unit> { updateRegistration() }

  fun addListener(listener: Callback<(state: NfcAdapterState) -> Unit>): ListenerSubscription {
    return listeners.add(listener)
  }

  fun addInternalListener(listener: (NfcAdapterState) -> Unit): () -> Unit {
    return internalListeners.addRemovable(listener)
  }

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != NfcAdapter.ACTION_ADAPTER_STATE_CHANGED) return
    val platformState = intent.getIntExtra(NfcAdapter.EXTRA_ADAPTER_STATE, NfcAdapter.STATE_OFF)
    val state = NfcAdapterState.fromPlatformState(platformState) ?: return
    // The receiver is exported, and its action is protected only where the platform declares it so.
    // A broadcast that disagrees with the adapter is forged or already overtaken by a later toggle,
    // whose own broadcast follows, so it must not disarm or re-arm reader mode.
    val isEnabled = context.nfcAdapter?.isEnabled == true
    if ((state == NfcAdapterState.ON) != isEnabled) return
    for (listener in internalListeners.snapshot) listener(state)
    for (listener in listeners.snapshot) listener.callAndForget(state)
  }

  private fun updateRegistration() {
    val shouldRegister = !listeners.isEmpty || !internalListeners.isEmpty
    val registered = registeredContext
    if (shouldRegister == (registered != null)) return
    if (registered == null) {
      val context = AndroidHost.context.applicationContext
      // The NFC service (com.android.nfc) sends this broadcast under its own UID, not the system
      // UID, so a non-exported receiver never gets it. Exporting is safe: the action is a protected
      // broadcast, which only privileged senders can send.
      ContextCompat.registerReceiver(context, this, IntentFilter(NfcAdapter.ACTION_ADAPTER_STATE_CHANGED), ContextCompat.RECEIVER_EXPORTED)
      registeredContext = context
    } else {
      registered.unregisterReceiver(this)
      registeredContext = null
    }
  }
}
