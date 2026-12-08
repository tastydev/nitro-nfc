package com.margelo.nitro.nitronfc

import android.nfc.tech.MifareClassic

/** Maps Android's `MifareClassic.getType()`. */
internal fun MifareClassicType.Companion.fromPlatformType(type: Int): MifareClassicType {
  return when (type) {
    MifareClassic.TYPE_CLASSIC -> MifareClassicType.CLASSIC
    MifareClassic.TYPE_PLUS -> MifareClassicType.PLUS
    MifareClassic.TYPE_PRO -> MifareClassicType.PRO
    else -> MifareClassicType.UNKNOWN
  }
}
