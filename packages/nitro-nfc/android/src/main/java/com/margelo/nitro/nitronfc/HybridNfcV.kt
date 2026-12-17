package com.margelo.nitro.nitronfc

import android.nfc.tech.NfcV
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/** ISO 15693 access through Android's `NfcV`, with block helpers in [NfcVCommands]. */
@Keep
@DoNotStrip
class HybridNfcV internal constructor(platform: NfcV, uid: ByteArray, connection: TagConnection) : HybridNfcVSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NFCV, connection)
  private val uid = uid.copyOf()
  private val blockCommands = NfcVCommands(platform, this.uid)

  override val technology: NfcTechnology = NfcTechnology.NFCV
  override val isConnected: Boolean
    get() = io.isConnected
  override val dsfId: Double? = (platform.dsfId.toInt() and 0xFF).toDouble()
  override val responseFlags: Double? = (platform.responseFlags.toInt() and 0xFF).toDouble()

  // The UID arrives least significant byte first; its second most significant byte is the IC manufacturer code.
  override val icManufacturerCode: Double = if (uid.size == UID_LENGTH) (uid[UID_LENGTH - 2].toInt() and 0xFF).toDouble() else 0.0
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { nfcV, frame -> nfcV.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { nfcV, frame -> nfcV.transceive(frame) }
  }

  override fun sendRequest(request: NfcVRequest): Promise<ArrayBuffer> {
    val frame = try {
      request.toFrame(uid)
    } catch (error: NfcException) {
      return Promise.rejected(error)
    }
    return io.run("sendRequest") { nfcV -> ArrayBuffer.copy(IoTimingRecorder.frame { nfcV.transceive(frame) }) }
  }

  override fun readBlocks(firstBlock: Double, count: Double): Promise<ArrayBuffer> {
    return io.run("readBlocks") {
      val first = NumberArguments.toInt(firstBlock, "firstBlock", 0, MAX_BLOCK)
      val blocks = NumberArguments.toInt(count, "count", 0, MAX_BLOCK + 1 - first)
      return@run ArrayBuffer.copy(blockCommands.readBlocks(first, blocks))
    }
  }

  override fun writeBlock(block: Double, data: ArrayBuffer): Promise<Unit> {
    val bytes = data.toByteArray()
    return io.run("writeBlock") {
      blockCommands.writeBlock(NumberArguments.toInt(block, "block", 0, MAX_BLOCK), bytes)
    }
  }

  override fun getSystemInfo(): Promise<NfcVSystemInfo> {
    return io.run("getSystemInfo") { NfcVSystemInfo.fromResponse(blockCommands.getSystemInfo()) }
  }

  companion object : HybridNfcVSpec.Companion {
    private const val UID_LENGTH = 8
    private const val MAX_BLOCK = 0xFFFF
  }
}
