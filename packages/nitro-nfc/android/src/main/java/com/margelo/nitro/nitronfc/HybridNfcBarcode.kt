package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcBarcode
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/** NFC Barcode access through Android's `NfcBarcode`. The barcode comes from discovery. */
@Keep
@DoNotStrip
class HybridNfcBarcode internal constructor(platform: NfcBarcode, connection: TagConnection) : HybridNfcBarcodeSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NFCBARCODE, connection)

  override val technology: NfcTechnology = NfcTechnology.NFCBARCODE
  override val isConnected: Boolean
    get() = io.isConnected
  override val type: NfcBarcodeType = NfcBarcodeType.fromPlatformType(platform.type)
  override val barcode: ArrayBuffer = ArrayBuffer.copy(platform.barcode)

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  companion object : HybridNfcBarcodeSpec.Companion
}
