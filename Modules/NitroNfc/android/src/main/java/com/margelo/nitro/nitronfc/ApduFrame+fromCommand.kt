package com.margelo.nitro.nitronfc

/**
 * Validates a JavaScript APDU command and copies its data. Call on the JavaScript thread, which
 * owns the buffer. Throws an `invalid-argument` [NfcException] for out-of-range fields.
 */
internal fun ApduFrame.Companion.from(command: ApduCommand): ApduFrame {
  val data = command.data?.toByteArray()
  if (data != null && data.size > ApduFrame.MAX_EXTENDED_DATA) {
    throw NfcException(NfcErrorCode.INVALID_ARGUMENT, "APDU data must be at most ${ApduFrame.MAX_EXTENDED_DATA} bytes.")
  }
  val le = command.le?.let { NumberArguments.toInt(it, "Le", 1, ApduFrame.MAX_EXTENDED_LE) }
  return ApduFrame(
    NumberArguments.toByte(command.cla, "CLA"),
    NumberArguments.toByte(command.ins, "INS"),
    NumberArguments.toByte(command.p1, "P1"),
    NumberArguments.toByte(command.p2, "P2"),
    data,
    le,
  )
}
