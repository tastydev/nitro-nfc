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
  private var isRegistered = false
  private val listeners = ListenerSet<Callback<(state: NfcAdapterState) -> Unit>> { updateRegistration() }
  private val internalListeners = ListenerSet<(NfcAdapterState) -> Unit> { updateRegistration() }

  private val context: Context
    get() = AndroidHost.context.applicationContext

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
    for (listener in internalListeners.snapshot) listener(state)
    for (listener in listeners.snapshot) listener.callAndForget(state)
  }

  private fun updateRegistration() {
    val shouldRegister = !listeners.isEmpty || !internalListeners.isEmpty
    if (shouldRegister == isRegistered) return
    if (shouldRegister) {
      // A system broadcast reaches non-exported receivers too.
      ContextCompat.registerReceiver(context, this, IntentFilter(NfcAdapter.ACTION_ADAPTER_STATE_CHANGED), ContextCompat.RECEIVER_NOT_EXPORTED)
    } else {
      context.unregisterReceiver(this)
    }
    isRegistered = shouldRegister
  }
}
