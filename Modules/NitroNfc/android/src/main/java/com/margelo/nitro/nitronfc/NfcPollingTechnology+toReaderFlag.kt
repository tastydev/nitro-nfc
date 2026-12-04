package com.margelo.nitro.nitronfc

import android.nfc.NfcAdapter

/** The `NfcAdapter.FLAG_READER_*` flag that polls for this technology. */
internal fun NfcPollingTechnology.toReaderFlag(): Int {
  return when (this) {
    NfcPollingTechnology.NFCA -> NfcAdapter.FLAG_READER_NFC_A
    NfcPollingTechnology.NFCB -> NfcAdapter.FLAG_READER_NFC_B
    NfcPollingTechnology.NFCF -> NfcAdapter.FLAG_READER_NFC_F
    NfcPollingTechnology.NFCV -> NfcAdapter.FLAG_READER_NFC_V
    NfcPollingTechnology.NFCBARCODE -> NfcAdapter.FLAG_READER_NFC_BARCODE
  }
}
