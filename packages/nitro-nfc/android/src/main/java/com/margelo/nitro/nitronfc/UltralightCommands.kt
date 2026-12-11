package com.margelo.nitro.nitronfc

import android.nfc.TagLostException
import android.nfc.tech.MifareUltralight
import java.io.ByteArrayOutputStream
import java.io.IOException

/**
 * NTAG and MIFARE Ultralight commands beyond Android's page read and write. A NAK or an unsupported
 * command leaves the tag halted, so callers reconnect through [reconnect] after one. Runs on
 * [NfcIoExecutor].
 */
internal class UltralightCommands(
  private val ultralight: MifareUltralight,
  private val reconnect: () -> Unit,
) {
  /** Whether FAST_READ works, decided by the first GET_VERSION; `null` until then. */
  private var supportsFastRead: Boolean? = null

  fun getVersion(): ByteArray {
    try {
      return exchange(byteArrayOf(GET_VERSION))
    } catch (error: TagLostException) {
      throw error
    } catch (error: IOException) {
      reconnect()
      throw error
    }
  }

  fun authenticatePassword(password: ByteArray): ByteArray {
    val response = try {
      exchange(byteArrayOf(PWD_AUTH) + password)
    } catch (error: TagLostException) {
      throw error
    } catch (error: IOException) {
      reconnect()
      throw NfcException(NfcErrorCode.AUTHENTICATION_FAILED, "The tag rejected the password.", error)
    }
    if (response.size != PACK_LENGTH) {
      throw NfcException(NfcErrorCode.AUTHENTICATION_FAILED, "The tag answered PWD_AUTH with ${response.size} bytes instead of a PACK.")
    }
    return response
  }

  fun readSignature(): ByteArray {
    return exchange(byteArrayOf(READ_SIG, 0x00))
  }

  fun readPageRange(firstPage: Int, pageCount: Int): ByteArray {
    if (pageCount == 0) return ByteArray(0)
    return if (fastReadSupported()) fastRead(firstPage, pageCount) else read(firstPage, pageCount)
  }

  /** One radio exchange, timed for `Nfc.addOnIoTimingListener`. */
  private fun exchange(frame: ByteArray): ByteArray {
    return IoTimingRecorder.frame { ultralight.transceive(frame) }
  }

  private fun fastReadSupported(): Boolean {
    val known = supportsFastRead
    if (known != null) return known
    val supported = try {
      val version = getVersion()
      // NTAG (product type 0x04) and Ultralight EV1 (0x03) implement FAST_READ.
      version.size >= 8 && (version[2].toInt() == NTAG_PRODUCT_TYPE || version[2].toInt() == ULTRALIGHT_PRODUCT_TYPE)
    } catch (error: TagLostException) {
      throw error
    } catch (error: IOException) {
      // The original Ultralight has no GET_VERSION; getVersion() already reconnected.
      false
    }
    supportsFastRead = supported
    return supported
  }

  private fun fastRead(firstPage: Int, pageCount: Int): ByteArray {
    val pagesPerRequest = maxOf(1, minOf(MAX_FAST_READ_PAGES, (ultralight.maxTransceiveLength - 2) / PAGE_SIZE))
    val output = ByteArrayOutputStream()
    var page = firstPage
    val lastPage = firstPage + pageCount - 1
    while (page <= lastPage) {
      val end = minOf(lastPage, page + pagesPerRequest - 1)
      val response = exchange(byteArrayOf(FAST_READ, page.toByte(), end.toByte()))
      // A short or long answer, such as a NAK, would shift every later page in the result.
      val expected = (end - page + 1) * PAGE_SIZE
      if (response.size != expected) {
        throw NfcException(NfcErrorCode.IO_FAILURE, "FAST_READ returned ${response.size} bytes instead of $expected.")
      }
      output.write(response)
      page = end + 1
    }
    return output.toByteArray()
  }

  private fun read(firstPage: Int, pageCount: Int): ByteArray {
    val output = ByteArrayOutputStream()
    var page = firstPage
    val endPage = firstPage + pageCount
    while (page < endPage) {
      // READ returns 4 pages; keep only the ones still needed.
      val pages = IoTimingRecorder.frame { ultralight.readPages(page) }
      val needed = minOf(PAGES_PER_READ, endPage - page)
      output.write(pages, 0, needed * PAGE_SIZE)
      page += needed
    }
    return output.toByteArray()
  }

  companion object {
    private const val GET_VERSION: Byte = 0x60
    private const val FAST_READ: Byte = 0x3A
    private const val PWD_AUTH: Byte = 0x1B
    private const val READ_SIG: Byte = 0x3C
    private const val PAGE_SIZE = 4
    private const val PAGES_PER_READ = 4
    private const val PACK_LENGTH = 2
    private const val MAX_FAST_READ_PAGES = 60
    private const val NTAG_PRODUCT_TYPE = 0x04
    private const val ULTRALIGHT_PRODUCT_TYPE = 0x03
  }
}
