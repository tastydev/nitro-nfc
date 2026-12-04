package com.margelo.nitro.nitronfc

import android.nfc.NdefMessage as AndroidNdefMessage

/** Copies an Android message into a JavaScript message. */
internal fun AndroidNdefMessage.toNitro(): NdefMessage {
  return NdefMessage(records.map { it.toNitro() }.toTypedArray())
}
