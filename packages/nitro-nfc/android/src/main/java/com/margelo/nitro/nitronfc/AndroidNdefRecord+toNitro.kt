package com.margelo.nitro.nitronfc

import com.margelo.nitro.core.ArrayBuffer
import android.nfc.NdefRecord as AndroidNdefRecord

/** Copies an Android record into a JavaScript record, reading the type as ISO-8859-1. */
internal fun AndroidNdefRecord.toNitro(): NdefRecord {
  return NdefRecord(
    NdefTypeNameFormat.fromPlatformTnf(tnf),
    String(type, Charsets.ISO_8859_1),
    ArrayBuffer.copy(id),
    ArrayBuffer.copy(payload),
  )
}
