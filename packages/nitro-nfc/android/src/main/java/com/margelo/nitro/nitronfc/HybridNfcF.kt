package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcF
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/**
 * FeliCa access through Android's `NfcF`. Packets cross the API without their length byte; see
 * [FeliCaFraming].
 */
@Keep
@DoNotStrip
class HybridNfcF internal constructor(platform: NfcF, connection: TagConnection) : HybridNfcFSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NFCF, connection, TimeoutTechnology({ platform.timeout }, { platform.timeout = it }))

  override val technology: NfcTechnology = NfcTechnology.NFCF
  override val isConnected: Boolean
    get() = io.isConnected
  override val systemCode: ArrayBuffer = ArrayBuffer.copy(platform.systemCode)
  override val manufacturer: ArrayBuffer? = ArrayBuffer.copy(platform.manufacturer)
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }
  override val timeout: Double
    get() = io.timeoutMs

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun setTimeout(timeoutMs: Double): Promise<Unit> = io.setTimeout(timeoutMs)

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { nfcF, packet -> FeliCaFraming.removeLength(nfcF.transceive(FeliCaFraming.addLength(packet))) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { nfcF, packet -> FeliCaFraming.removeLength(nfcF.transceive(FeliCaFraming.addLength(packet))) }
  }

  companion object : HybridNfcFSpec.Companion
}
