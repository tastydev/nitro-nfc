package com.margelo.nitro.nitronfc

import android.nfc.tech.IsoDep
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/**
 * ISO-DEP access through Android's `IsoDep`.
 *
 * @param applicationData The ATQB application data from the tag's `NfcB`, for type B cards.
 */
@Keep
@DoNotStrip
class HybridIsoDep internal constructor(
  platform: IsoDep,
  applicationData: ByteArray?,
  connection: TagConnection,
) : HybridIsoDepSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.ISODEP, connection, TimeoutTechnology({ platform.timeout }, { platform.timeout = it }))

  override val technology: NfcTechnology = NfcTechnology.ISODEP
  override val isConnected: Boolean
    get() = io.isConnected
  override val historicalBytes: ArrayBuffer? = platform.historicalBytes?.let { ArrayBuffer.copy(it) }
  override val hiLayerResponse: ArrayBuffer? = platform.hiLayerResponse?.let { ArrayBuffer.copy(it) }
  override val applicationData: ArrayBuffer? = applicationData?.let { ArrayBuffer.copy(it) }
  override val initialSelectedAid: String? = null
  override val isExtendedLengthApduSupported: Boolean by lazy { platform.isExtendedLengthApduSupported }
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }
  override val timeout: Double
    get() = io.timeoutMs

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun setTimeout(timeoutMs: Double): Promise<Unit> = io.setTimeout(timeoutMs)

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { isoDep, frame -> isoDep.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { isoDep, frame -> isoDep.transceive(frame) }
  }

  override fun sendApdu(command: ApduCommand): Promise<ApduResponse> {
    val frame = try {
      ApduFrame.from(command)
    } catch (error: NfcException) {
      return Promise.rejected(error)
    }
    if (frame.isExtended && !isExtendedLengthApduSupported) {
      return Promise.rejected(NfcException(NfcErrorCode.NOT_SUPPORTED, "This device cannot send extended-length APDUs."))
    }
    return io.run("sendApdu") { isoDep ->
      ApduExchange.send(frame, io::requireConnected) { apdu ->
        IoTimingRecorder.frame { isoDep.transceive(apdu) }
      }
    }
  }

  companion object : HybridIsoDepSpec.Companion
}
