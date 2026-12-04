package com.margelo.nitro.nitronfc

import android.nfc.NfcAdapter

/** The `enableReaderMode` flags: the polled technologies plus the NDEF-check and sound options. */
internal fun NfcReaderSessionOptions.toReaderFlags(): Int {
  var flags = technologies.fold(0) { combined, technology -> combined or technology.toReaderFlag() }
  if (skipNdefCheck) flags = flags or NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK
  if (!playPlatformSounds) flags = flags or NfcAdapter.FLAG_READER_NO_PLATFORM_SOUNDS
  return flags
}
