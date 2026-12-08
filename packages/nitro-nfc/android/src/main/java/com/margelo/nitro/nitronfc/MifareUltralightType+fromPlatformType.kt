package com.margelo.nitro.nitronfc

import android.nfc.tech.MifareUltralight

/** Maps Android's `MifareUltralight.getType()`. */
internal fun MifareUltralightType.Companion.fromPlatformType(type: Int): MifareUltralightType {
  return when (type) {
    MifareUltralight.TYPE_ULTRALIGHT -> MifareUltralightType.ULTRALIGHT
    MifareUltralight.TYPE_ULTRALIGHT_C -> MifareUltralightType.ULTRALIGHTC
    else -> MifareUltralightType.UNKNOWN
  }
}
