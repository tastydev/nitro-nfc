package com.margelo.nitro.nitronfc

import android.content.Context
import android.nfc.NfcAdapter

/** The device's NFC adapter, or `null` when the device has no NFC. */
internal val Context.nfcAdapter: NfcAdapter?
  get() = NfcAdapter.getDefaultAdapter(this)
