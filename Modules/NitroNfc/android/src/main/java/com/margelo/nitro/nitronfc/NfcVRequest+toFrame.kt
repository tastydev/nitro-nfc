package com.margelo.nitro.nitronfc

/**
 * Builds the raw ISO 15693 frame: flags, command, the UID when the Address flag is set, then the
 * parameters. Call on the JavaScript thread, which owns the data buffer.
 */
internal fun NfcVRequest.toFrame(uid: ByteArray): ByteArray {
  val flagsByte = NumberArguments.toByte(flags, "The request flags")
  val commandByte = NumberArguments.toByte(command, "The command code")
  val parameters = data.toByteArray()
  val address = if ((flagsByte and NfcVCommands.FLAG_ADDRESS) != 0) uid else ByteArray(0)
  return byteArrayOf(flagsByte.toByte(), commandByte.toByte()) + address + parameters
}
