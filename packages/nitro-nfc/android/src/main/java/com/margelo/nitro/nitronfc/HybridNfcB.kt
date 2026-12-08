package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcB
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/** ISO 14443-3B access through Android's `NfcB`. */
@Keep
@DoNotStrip
class HybridNfcB internal constructor(platform: NfcB, connection: TagConnection) : HybridNfcBSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NFCB, connection)

  override val technology: NfcTechnology = NfcTechnology.NFCB
  override val isConnected: Boolean
    get() = io.isConnected
  override val applicationData: ArrayBuffer = ArrayBuffer.copy(platform.applicationData)
  override val protocolInfo: ArrayBuffer = ArrayBuffer.copy(platform.protocolInfo)
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun transceive(data: ArrayBuffer): Promise<ArrayBuffer> {
    return io.transceive(data) { nfcB, frame -> nfcB.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands) { nfcB, frame -> nfcB.transceive(frame) }
  }

  companion object : HybridNfcBSpec.Companion
}
