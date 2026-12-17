package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcA
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/** ISO 14443-3A access through Android's `NfcA`. */
@Keep
@DoNotStrip
class HybridNfcA internal constructor(platform: NfcA, connection: TagConnection) : HybridNfcASpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NFCA, connection, TimeoutTechnology({ platform.timeout }, { platform.timeout = it }))

  override val technology: NfcTechnology = NfcTechnology.NFCA
  override val isConnected: Boolean
    get() = io.isConnected
  override val atqa: ArrayBuffer? = ArrayBuffer.copy(platform.atqa)
  override val sak: Double? = platform.sak.toDouble()
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }
  override val timeout: Double
    get() = io.timeoutMs

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun setTimeout(timeoutMs: Double): Promise<Unit> = io.setTimeout(timeoutMs)

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { nfcA, frame -> nfcA.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { nfcA, frame -> nfcA.transceive(frame) }
  }

  companion object : HybridNfcASpec.Companion
}
