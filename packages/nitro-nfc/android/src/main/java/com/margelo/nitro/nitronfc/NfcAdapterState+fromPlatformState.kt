package com.margelo.nitro.nitronfc

import android.nfc.NfcAdapter

/** Maps `NfcAdapter.EXTRA_ADAPTER_STATE`, or returns `null` for an unknown state. */
internal fun NfcAdapterState.Companion.fromPlatformState(state: Int): NfcAdapterState? {
  return when (state) {
    NfcAdapter.STATE_OFF -> NfcAdapterState.OFF
    NfcAdapter.STATE_TURNING_ON -> NfcAdapterState.TURNINGON
    NfcAdapter.STATE_ON -> NfcAdapterState.ON
    NfcAdapter.STATE_TURNING_OFF -> NfcAdapterState.TURNINGOFF
    else -> null
  }
}
