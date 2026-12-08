package com.margelo.nitro.nitronfc

import android.nfc.TagLostException
import android.nfc.tech.NfcV
import java.io.ByteArrayOutputStream
import java.io.IOException

/**
 * ISO 15693 block commands in addressed, high-data-rate mode. Block numbers above 255 use the
 * extended commands of ISO 15693-3:2009. Runs on [NfcIoExecutor].
 *
 * @param uid The tag UID as Android reports it (least significant byte first), which is the order
 *   addressed frames carry it in.
 */
internal class NfcVCommands(private val nfcV: NfcV, private val uid: ByteArray) {
  /** Reads blocks in multi-block requests, falling back to single-block reads when the tag rejects them. */
  fun readBlocks(firstBlock: Int, count: Int): ByteArray {
    val output = ByteArrayOutputStream()
    var block = firstBlock
    var remaining = count
    var multipleSupported = true
    while (remaining > 0) {
      if (multipleSupported) {
        val blocks = minOf(remaining, MAX_BLOCKS_PER_READ)
        val data = tryReadMultiple(block, blocks)
        if (data != null) {
          output.write(data)
          block += blocks
          remaining -= blocks
          continue
        }
        multipleSupported = false
      }
      output.write(payloadOf(exchange(readSingleFrame(block)), "readBlocks"))
      block++
      remaining--
    }
    return output.toByteArray()
  }

  fun writeBlock(block: Int, data: ByteArray) {
    val command = if (block > MAX_SHORT_BLOCK) EXT_WRITE_SINGLE else WRITE_SINGLE
    payloadOf(exchange(frame(command, blockNumber(block) + data)), "writeBlock")
  }

  /** Returns the response after its flags byte. */
  fun getSystemInfo(): ByteArray {
    return payloadOf(exchange(frame(GET_SYSTEM_INFO, ByteArray(0))), "getSystemInfo")
  }

  private fun tryReadMultiple(block: Int, blocks: Int): ByteArray? {
    val lastBlock = block + blocks - 1
    val parameters = if (lastBlock > MAX_SHORT_BLOCK) {
      blockNumber(block, extended = true) + byteArrayOf(((blocks - 1) and 0xFF).toByte(), ((blocks - 1) shr 8).toByte())
    } else {
      byteArrayOf(block.toByte(), (blocks - 1).toByte())
    }
    val command = if (lastBlock > MAX_SHORT_BLOCK) EXT_READ_MULTIPLE else READ_MULTIPLE
    val response = try {
      exchange(frame(command, parameters))
    } catch (error: TagLostException) {
      throw error
    } catch (error: IOException) {
      // Tags without multi-block reads stay silent, which Android reports as a failed transceive.
      return null
    }
    if (response.isEmpty() || (response[0].toInt() and FLAG_ERROR) != 0) return null
    return response.copyOfRange(1, response.size)
  }

  /** One radio exchange, timed for `Nfc.addOnIoTimingListener`. */
  private fun exchange(frame: ByteArray): ByteArray {
    return IoTimingRecorder.frame { nfcV.transceive(frame) }
  }

  private fun readSingleFrame(block: Int): ByteArray {
    val command = if (block > MAX_SHORT_BLOCK) EXT_READ_SINGLE else READ_SINGLE
    return frame(command, blockNumber(block))
  }

  private fun blockNumber(block: Int, extended: Boolean = block > MAX_SHORT_BLOCK): ByteArray {
    return if (extended) byteArrayOf((block and 0xFF).toByte(), (block shr 8).toByte()) else byteArrayOf(block.toByte())
  }

  private fun frame(command: Int, parameters: ByteArray): ByteArray {
    return byteArrayOf(REQUEST_FLAGS.toByte(), command.toByte()) + uid + parameters
  }

  private fun payloadOf(response: ByteArray, operation: String): ByteArray {
    if (response.isEmpty()) throw NfcException(NfcErrorCode.IO_FAILURE, "$operation got an empty response.")
    val flags = response[0].toInt() and 0xFF
    if ((flags and FLAG_ERROR) != 0) {
      val code = if (response.size > 1) "0x%02X".format(response[1].toInt() and 0xFF) else "unknown"
      throw NfcException(NfcErrorCode.IO_FAILURE, "$operation failed with ISO 15693 error $code.")
    }
    return response.copyOfRange(1, response.size)
  }

  companion object {
    /** High data rate plus addressed mode. */
    const val REQUEST_FLAGS = 0x22
    const val FLAG_ADDRESS = 0x20
    private const val FLAG_ERROR = 0x01
    private const val MAX_SHORT_BLOCK = 0xFF
    private const val MAX_BLOCKS_PER_READ = 16
    private const val READ_SINGLE = 0x20
    private const val WRITE_SINGLE = 0x21
    private const val READ_MULTIPLE = 0x23
    private const val GET_SYSTEM_INFO = 0x2B
    private const val EXT_READ_SINGLE = 0x30
    private const val EXT_WRITE_SINGLE = 0x31
    private const val EXT_READ_MULTIPLE = 0x33
  }
}
