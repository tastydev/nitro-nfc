package com.margelo.nitro.nitronfc

import com.margelo.nitro.core.ArrayBuffer
import java.io.ByteArrayOutputStream

/**
 * Sends one APDU and follows the ISO 7816-4 status words that ask for another exchange, without
 * returning to JavaScript in between:
 * - `61xx`: more data is available, fetched with GET RESPONSE on the command's logical channel.
 *   For a CLA without an ISO 7816-4 channel encoding the `61xx` is returned, so the caller decides.
 * - `6Cxx`: wrong Le, so the command is sent once more with Le `xx`.
 *
 * Runs on [NfcIoExecutor].
 */
internal object ApduExchange {
  private const val SW1_MORE_DATA = 0x61
  private const val SW1_WRONG_LENGTH = 0x6C
  private const val INS_GET_RESPONSE = 0xC0
  private const val MAX_GET_RESPONSE_ROUNDS = 64

  fun send(frame: ApduFrame, requireConnected: () -> Unit, transceive: (ByteArray) -> ByteArray): ApduResponse {
    val data = ByteArrayOutputStream()
    val continuationCla = getResponseCla(frame.cla)
    var request = frame
    var response = transceive(request.encode())
    var correctedLe = false
    var rounds = 0
    while (true) {
      if (response.size < 2) {
        throw NfcException(NfcErrorCode.IO_FAILURE, "The card returned ${response.size} bytes, fewer than a status word.")
      }
      val sw1 = response[response.size - 2].toInt() and 0xFF
      val sw2 = response[response.size - 1].toInt() and 0xFF
      if (sw1 == SW1_WRONG_LENGTH && !correctedLe) {
        correctedLe = true
        request = request.withLe(lengthOf(sw2))
        requireConnected()
        response = transceive(request.encode())
        continue
      }
      data.write(response, 0, response.size - 2)
      if (sw1 == SW1_MORE_DATA && continuationCla != null && rounds < MAX_GET_RESPONSE_ROUNDS) {
        rounds++
        correctedLe = false
        request = ApduFrame(continuationCla, INS_GET_RESPONSE, 0, 0, null, lengthOf(sw2))
        requireConnected()
        response = transceive(request.encode())
        continue
      }
      return ApduResponse(ArrayBuffer.copy(data.toByteArray()), ((sw1 shl 8) or sw2).toDouble())
    }
  }

  /**
   * The CLA of a GET RESPONSE on the same logical channel as [cla], without its chaining and
   * secure messaging bits, or `null` when ISO 7816-4 defines no channel encoding for [cla]. The
   * proprietary classes (bit 8 set) follow the same layout, as in GlobalPlatform.
   */
  private fun getResponseCla(cla: Int): Int? {
    return when {
      cla == 0xFF -> null
      // x1xx xxxx: channels 4–19, numbered from 4 in the low four bits.
      (cla and 0x40) != 0 -> 0x40 or (cla and 0x0F)
      // x00x xxxx: channels 0–3 in the low two bits.
      (cla and 0x20) == 0 -> cla and 0x03
      // x01x xxxx: reserved for future use.
      else -> null
    }
  }

  /** SW2 `00` means 256 bytes. */
  private fun lengthOf(sw2: Int): Int {
    return if (sw2 == 0) ApduFrame.MAX_SHORT_LE else sw2
  }
}
