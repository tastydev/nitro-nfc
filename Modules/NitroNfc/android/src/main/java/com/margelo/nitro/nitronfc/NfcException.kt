package com.margelo.nitro.nitronfc

/**
 * An NFC failure whose message starts with `[nitro-nfc:<code>]`, so JavaScript can tell failures
 * apart with `getNfcErrorCode`.
 */
internal class NfcException(
  val errorCode: NfcErrorCode,
  message: String,
  cause: Throwable? = null,
) : Exception("[nitro-nfc:${errorCode.code}] $message", cause) {
  companion object
}
