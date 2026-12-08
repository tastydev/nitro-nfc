package com.margelo.nitro.nitronfc

import android.nfc.FormatException
import android.nfc.TagLostException
import java.io.IOException

/**
 * Maps an Android NFC failure during [operation] to an [NfcException]. Already-mapped
 * [NfcException]s pass through unchanged.
 */
internal fun NfcException.Companion.fromPlatformError(error: Throwable, operation: String): NfcException {
  return when (error) {
    is NfcException -> error
    is TagLostException -> NfcException(NfcErrorCode.TAG_LOST, "The tag left the field during $operation.", error)
    // Android throws this for a Tag object replaced by a newer discovery of the same tag.
    is SecurityException -> NfcException(NfcErrorCode.TAG_LOST, "The tag is out of date during $operation; discover it again.", error)
    is FormatException -> NfcException(NfcErrorCode.INVALID_ARGUMENT, "The tag returned malformed NDEF data during $operation.", error)
    is IllegalStateException -> NfcException(NfcErrorCode.NOT_CONNECTED, "$operation needs a connected handle: ${error.message}", error)
    is IllegalArgumentException, is IndexOutOfBoundsException ->
      NfcException(NfcErrorCode.INVALID_ARGUMENT, "$operation rejected its arguments: ${error.message}", error)
    is IOException -> NfcException(NfcErrorCode.IO_FAILURE, "$operation failed: ${error.message ?: "the tag did not respond"}.", error)
    else -> NfcException(NfcErrorCode.IO_FAILURE, "$operation failed: ${error.message ?: error.javaClass.simpleName}.", error)
  }
}
