package com.margelo.nitro.nitronfc

import android.nfc.tech.Ndef

/** Maps the type string of Android's `Ndef.getType()`. */
internal fun NdefTagType.Companion.fromPlatformType(type: String?): NdefTagType {
  return when (type) {
    Ndef.NFC_FORUM_TYPE_1 -> NdefTagType.NFCFORUMTYPE1
    Ndef.NFC_FORUM_TYPE_2 -> NdefTagType.NFCFORUMTYPE2
    Ndef.NFC_FORUM_TYPE_3 -> NdefTagType.NFCFORUMTYPE3
    Ndef.NFC_FORUM_TYPE_4 -> NdefTagType.NFCFORUMTYPE4
    Ndef.MIFARE_CLASSIC -> NdefTagType.MIFARECLASSIC
    // Android reports ISO 15693 NDEF tags with these unpublished names.
    "com.nxp.ndef.icodesli", "org.nfcforum.ndef.type5" -> NdefTagType.NFCFORUMTYPE5
    else -> NdefTagType.UNKNOWN
  }
}
