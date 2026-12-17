package com.margelo.nitro.nitronfc

import android.nfc.tech.MifareClassic
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise
import java.io.ByteArrayOutputStream

/** MIFARE Classic access through Android's `MifareClassic`. */
@Keep
@DoNotStrip
class HybridMifareClassic internal constructor(private val platform: MifareClassic, connection: TagConnection) : HybridMifareClassicSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.MIFARECLASSIC, connection, TimeoutTechnology({ platform.timeout }, { platform.timeout = it }))

  override val technology: NfcTechnology = NfcTechnology.MIFARECLASSIC
  override val isConnected: Boolean
    get() = io.isConnected
  override val type: MifareClassicType = MifareClassicType.fromPlatformType(platform.type)
  override val size: Double = platform.size.toDouble()
  override val sectorCount: Double = platform.sectorCount.toDouble()
  override val blockCount: Double = platform.blockCount.toDouble()
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }
  override val timeout: Double
    get() = io.timeoutMs

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun setTimeout(timeoutMs: Double): Promise<Unit> = io.setTimeout(timeoutMs)

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { classic, frame -> classic.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { classic, frame -> classic.transceive(frame) }
  }

  override fun getBlockCountInSector(sector: Double): Double {
    return platform.getBlockCountInSector(sectorIndex(sector)).toDouble()
  }

  override fun sectorToBlock(sector: Double): Double {
    return platform.sectorToBlock(sectorIndex(sector)).toDouble()
  }

  override fun blockToSector(block: Double): Double {
    return platform.blockToSector(blockIndex(block)).toDouble()
  }

  override fun authenticateSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType): Promise<Boolean> {
    val keyBytes = key.toByteArray()
    return io.run("authenticateSector") { authenticate(it, sectorIndex(sector), keyBytes, keyType) }
  }

  override fun readBlock(block: Double): Promise<ArrayBuffer> {
    return io.run("readBlock") { ArrayBuffer.copy(it.readBlock(blockIndex(block))) }
  }

  override fun writeBlock(block: Double, data: ArrayBuffer): Promise<Unit> {
    val bytes = data.toByteArray()
    return io.run("writeBlock") {
      NumberArguments.requireSize(bytes, MifareClassic.BLOCK_SIZE, "A block")
      it.writeBlock(blockIndex(block), bytes)
    }
  }

  override fun increment(block: Double, value: Double): Promise<Unit> {
    return io.run("increment") { it.increment(blockIndex(block), NumberArguments.toInt(value, "The value", 0, Int.MAX_VALUE)) }
  }

  override fun decrement(block: Double, value: Double): Promise<Unit> {
    return io.run("decrement") { it.decrement(blockIndex(block), NumberArguments.toInt(value, "The value", 0, Int.MAX_VALUE)) }
  }

  override fun transfer(block: Double): Promise<Unit> {
    return io.run("transfer") { it.transfer(blockIndex(block)) }
  }

  override fun restore(block: Double): Promise<Unit> {
    return io.run("restore") { it.restore(blockIndex(block)) }
  }

  override fun readSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType): Promise<ArrayBuffer> {
    val keyBytes = key.toByteArray()
    return io.run("readSector") { classic ->
      val index = sectorIndex(sector)
      if (!authenticate(classic, index, keyBytes, keyType)) {
        throw NfcException(NfcErrorCode.AUTHENTICATION_FAILED, "Sector $index rejected the key.")
      }
      val firstBlock = classic.sectorToBlock(index)
      val output = ByteArrayOutputStream()
      for (block in firstBlock until firstBlock + classic.getBlockCountInSector(index)) {
        output.write(IoTimingRecorder.frame { classic.readBlock(block) })
      }
      return@run ArrayBuffer.copy(output.toByteArray())
    }
  }

  private fun authenticate(classic: MifareClassic, sector: Int, key: ByteArray, keyType: MifareClassicKeyType): Boolean {
    NumberArguments.requireSize(key, MifareClassic.KEY_DEFAULT.size, "The key")
    return IoTimingRecorder.frame {
      when (keyType) {
        MifareClassicKeyType.A -> classic.authenticateSectorWithKeyA(sector, key)
        MifareClassicKeyType.B -> classic.authenticateSectorWithKeyB(sector, key)
      }
    }
  }

  private fun sectorIndex(sector: Double): Int {
    return NumberArguments.toInt(sector, "The sector", 0, platform.sectorCount - 1)
  }

  private fun blockIndex(block: Double): Int {
    return NumberArguments.toInt(block, "The block", 0, platform.blockCount - 1)
  }

  companion object : HybridMifareClassicSpec.Companion
}
