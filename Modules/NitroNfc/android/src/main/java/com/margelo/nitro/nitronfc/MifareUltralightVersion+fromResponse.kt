package com.margelo.nitro.nitronfc

/** Decodes the 8-byte GET_VERSION response of NTAG and Ultralight EV1 tags. */
internal fun MifareUltralightVersion.Companion.fromResponse(response: ByteArray): MifareUltralightVersion {
  if (response.size < 8) {
    throw NfcException(NfcErrorCode.IO_FAILURE, "GET_VERSION returned ${response.size} bytes instead of 8.")
  }
  fun byteAt(index: Int): Double = (response[index].toInt() and 0xFF).toDouble()
  return MifareUltralightVersion(byteAt(1), byteAt(2), byteAt(3), byteAt(4), byteAt(5), byteAt(6), byteAt(7))
}
