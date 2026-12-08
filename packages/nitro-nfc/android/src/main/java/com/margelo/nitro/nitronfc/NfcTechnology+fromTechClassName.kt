package com.margelo.nitro.nitronfc

import android.nfc.tech.IsoDep
import android.nfc.tech.MifareClassic
import android.nfc.tech.MifareUltralight
import android.nfc.tech.Ndef
import android.nfc.tech.NdefFormatable
import android.nfc.tech.NfcA
import android.nfc.tech.NfcB
import android.nfc.tech.NfcBarcode
import android.nfc.tech.NfcF
import android.nfc.tech.NfcV

/** Maps a class name from `Tag.getTechList()`, or returns `null` for a technology this module does not expose. */
internal fun NfcTechnology.Companion.fromTechClassName(className: String): NfcTechnology? {
  return when (className) {
    Ndef::class.java.name -> NfcTechnology.NDEF
    NdefFormatable::class.java.name -> NfcTechnology.NDEFFORMATABLE
    IsoDep::class.java.name -> NfcTechnology.ISODEP
    NfcA::class.java.name -> NfcTechnology.NFCA
    NfcB::class.java.name -> NfcTechnology.NFCB
    NfcF::class.java.name -> NfcTechnology.NFCF
    NfcV::class.java.name -> NfcTechnology.NFCV
    MifareClassic::class.java.name -> NfcTechnology.MIFARECLASSIC
    MifareUltralight::class.java.name -> NfcTechnology.MIFAREULTRALIGHT
    NfcBarcode::class.java.name -> NfcTechnology.NFCBARCODE
    else -> null
  }
}
