package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcBarcode

/** Maps Android's `NfcBarcode.getType()`. */
internal fun NfcBarcodeType.Companion.fromPlatformType(type: Int): NfcBarcodeType {
  return when (type) {
    NfcBarcode.TYPE_KOVIO -> NfcBarcodeType.KOVIO
    else -> NfcBarcodeType.UNKNOWN
  }
}
