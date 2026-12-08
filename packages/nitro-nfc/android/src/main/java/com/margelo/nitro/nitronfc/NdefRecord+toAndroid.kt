package com.margelo.nitro.nitronfc

import android.nfc.NdefRecord as AndroidNdefRecord

/**
 * Copies a JavaScript record into an Android record. The type is read back as ISO-8859-1 bytes.
 * Throws `IllegalArgumentException` for a type character above U+00FF or fields Android rejects
 * for the TNF. Call on the JavaScript thread, which owns the buffers.
 */
internal fun NdefRecord.toAndroid(): AndroidNdefRecord {
  require(type.all { it.code <= 0xFF }) { "The record type contains a character outside ISO-8859-1." }
  return AndroidNdefRecord(tnf.value.toShort(), type.toByteArray(Charsets.ISO_8859_1), id.toByteArray(), payload.toByteArray())
}
