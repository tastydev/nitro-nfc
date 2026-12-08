package com.margelo.nitro.nitronfc

import android.nfc.NdefMessage as AndroidNdefMessage

/**
 * Copies a JavaScript message into an Android message. Throws `IllegalArgumentException` for an
 * empty message or an invalid record. Call on the JavaScript thread, which owns the buffers.
 */
internal fun NdefMessage.toAndroid(): AndroidNdefMessage {
  require(records.isNotEmpty()) { "An NDEF message needs at least one record." }
  return AndroidNdefMessage(records.map { it.toAndroid() }.toTypedArray())
}
