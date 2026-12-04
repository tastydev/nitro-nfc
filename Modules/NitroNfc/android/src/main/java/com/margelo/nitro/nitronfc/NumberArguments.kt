package com.margelo.nitro.nitronfc

/**
 * Validates JavaScript numbers and byte arrays passed to the NFC API. Each check throws an
 * `invalid-argument` [NfcException] naming the argument.
 */
internal object NumberArguments {
  fun toInt(value: Double, name: String, minimum: Int, maximum: Int): Int {
    if (!value.isFinite() || value != Math.floor(value) || value < minimum || value > maximum) {
      throw NfcException(NfcErrorCode.INVALID_ARGUMENT, "$name must be an integer from $minimum to $maximum.")
    }
    return value.toInt()
  }

  fun toByte(value: Double, name: String): Int {
    return toInt(value, name, 0, 0xFF)
  }

  fun requireSize(bytes: ByteArray, size: Int, name: String) {
    if (bytes.size != size) {
      throw NfcException(NfcErrorCode.INVALID_ARGUMENT, "$name must be $size bytes, not ${bytes.size}.")
    }
  }
}
