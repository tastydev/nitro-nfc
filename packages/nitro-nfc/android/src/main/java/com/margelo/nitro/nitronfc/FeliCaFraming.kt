package com.margelo.nitro.nitronfc

/**
 * Android's `NfcF.transceive` takes and returns FeliCa packets with a leading length byte, while
 * iOS works without it. The public contract is the iOS one, so Android adds and strips the byte.
 */
internal object FeliCaFraming {
  private const val MAX_PACKET = 254

  fun addLength(packet: ByteArray): ByteArray {
    require(packet.isNotEmpty() && packet.size <= MAX_PACKET) { "A FeliCa packet must be 1 to $MAX_PACKET bytes." }
    return byteArrayOf((packet.size + 1).toByte()) + packet
  }

  fun removeLength(response: ByteArray): ByteArray {
    if (response.isEmpty()) {
      throw NfcException(NfcErrorCode.IO_FAILURE, "The FeliCa card returned an empty response.")
    }
    return response.copyOfRange(1, response.size)
  }
}
