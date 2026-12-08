package com.margelo.nitro.nitronfc

import android.nfc.NfcAdapter
import android.os.Bundle

/** The `enableReaderMode` extras: the presence check delay, when set. */
internal fun NfcReaderSessionOptions.toReaderExtras(): Bundle {
  val extras = Bundle()
  val delay = presenceCheckDelayMs
  if (delay != null) {
    extras.putInt(NfcAdapter.EXTRA_READER_PRESENCE_CHECK_DELAY, NumberArguments.toInt(delay, "presenceCheckDelayMs", 1, Int.MAX_VALUE))
  }
  return extras
}
