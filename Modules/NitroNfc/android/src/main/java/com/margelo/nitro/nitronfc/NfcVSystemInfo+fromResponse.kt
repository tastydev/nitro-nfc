package com.margelo.nitro.nitronfc

/**
 * Decodes a Get System Information response after its flags byte: the info flags, the 8-byte UID,
 * then DSFID, AFI, memory size and IC reference, each present only when its info flag is set.
 */
internal fun NfcVSystemInfo.Companion.fromResponse(payload: ByteArray): NfcVSystemInfo {
  if (payload.size < 9) {
    throw NfcException(NfcErrorCode.IO_FAILURE, "The system information response is ${payload.size} bytes, too short.")
  }
  val infoFlags = payload[0].toInt() and 0xFF
  var position = 9
  fun next(): Int {
    if (position >= payload.size) throw NfcException(NfcErrorCode.IO_FAILURE, "The system information response is truncated.")
    return payload[position++].toInt() and 0xFF
  }
  val dsfId = if ((infoFlags and 0x01) != 0) next().toDouble() else null
  val afi = if ((infoFlags and 0x02) != 0) next().toDouble() else null
  var blockCount: Double? = null
  var blockSize: Double? = null
  if ((infoFlags and 0x04) != 0) {
    blockCount = (next() + 1).toDouble()
    blockSize = ((next() and 0x1F) + 1).toDouble()
  }
  val icReference = if ((infoFlags and 0x08) != 0) next().toDouble() else null
  return NfcVSystemInfo(dsfId, afi, blockSize, blockCount, icReference)
}
