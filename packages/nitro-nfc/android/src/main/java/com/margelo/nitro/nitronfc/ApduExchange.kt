package com.margelo.nitro.nitronfc

import com.margelo.nitro.core.ArrayBuffer
import java.io.ByteArrayOutputStream

/**
 * Sends one APDU and follows the ISO 7816-4 status words that ask for another exchange, without
 * returning to JavaScript in between:
 * - `61xx`: more data is available, fetched with GET RESPONSE.
 * - `6Cxx`: wrong Le, so the command is sent once more with Le `xx`.
 *
 * Runs on [NfcIoExecutor].
 */
internal object ApduExchange {
  private const val SW1_MORE_DATA = 0x61
  private const val SW1_WRONG_LENGTH = 0x6C
  private const val INS_GET_RESPONSE = 0xC0
  private const val MAX_GET_RESPONSE_ROUNDS = 64

  fun send(frame: ApduFrame, transceive: (ByteArray) -> ByteArray): ApduResponse {
    val data = ByteArrayOutputStream()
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
        response = transceive(request.encode())
        continue
      }
      data.write(response, 0, response.size - 2)
      if (sw1 == SW1_MORE_DATA && rounds < MAX_GET_RESPONSE_ROUNDS) {
        rounds++
        // GET RESPONSE keeps the command's logical channel (the low CLA bits).
        val getResponse = ApduFrame(frame.cla and 0x03, INS_GET_RESPONSE, 0, 0, null, lengthOf(sw2))
        response = transceive(getResponse.encode())
        continue
      }
      return ApduResponse(ArrayBuffer.copy(data.toByteArray()), ((sw1 shl 8) or sw2).toDouble())
    }
  }

  /** SW2 `00` means 256 bytes. */
  private fun lengthOf(sw2: Int): Int {
    return if (sw2 == 0) ApduFrame.MAX_SHORT_LE else sw2
  }
}
