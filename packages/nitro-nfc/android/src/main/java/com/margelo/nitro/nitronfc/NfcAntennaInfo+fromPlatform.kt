package com.margelo.nitro.nitronfc

import android.os.Build
import androidx.annotation.RequiresApi
import android.nfc.NfcAntennaInfo as AndroidNfcAntennaInfo

/** Copies Android's antenna info (API 34+), converting its millimeter values to numbers. */
@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal fun NfcAntennaInfo.Companion.fromPlatform(info: AndroidNfcAntennaInfo): NfcAntennaInfo {
  val antennas = info.availableNfcAntennas.map { NfcAntennaPosition(it.locationX.toDouble(), it.locationY.toDouble()) }
  return NfcAntennaInfo(info.deviceWidth.toDouble(), info.deviceHeight.toDouble(), info.isDeviceFoldable, antennas.toTypedArray())
}
