package com.margelo.nitro.nitronfc

/**
 * The codes of `[nitro-nfc:<code>]` error messages, parsed by `getNfcErrorCode` in JavaScript.
 */
internal enum class NfcErrorCode(val code: String) {
  TAG_LOST("tag-lost"),
  IO_FAILURE("io-failure"),
  NOT_CONNECTED("not-connected"),
  AUTHENTICATION_FAILED("authentication-failed"),
  NOT_WRITABLE("not-writable"),
  MESSAGE_TOO_LARGE("message-too-large"),
  INVALID_ARGUMENT("invalid-argument"),
  SESSION_ACTIVE("session-active"),
  SESSION_INVALIDATED("session-invalidated"),
  NOT_ENABLED("not-enabled"),
  NOT_SUPPORTED("not-supported"),
}
