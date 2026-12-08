/// The codes of `[nitro-nfc:<code>]` error messages, parsed by `getNfcErrorCode` in JavaScript.
enum NfcErrorCode: String {
  case tagLost = "tag-lost"
  case ioFailure = "io-failure"
  case notConnected = "not-connected"
  case authenticationFailed = "authentication-failed"
  case notWritable = "not-writable"
  case messageTooLarge = "message-too-large"
  case invalidArgument = "invalid-argument"
  case sessionActive = "session-active"
  case sessionInvalidated = "session-invalidated"
  case notEnabled = "not-enabled"
  case notSupported = "not-supported"
}

/// An NFC failure whose message starts with `[nitro-nfc:<code>]`, so JavaScript can tell failures
/// apart with `getNfcErrorCode`. nitro-core turns a thrown or rejected Swift error into a JavaScript
/// `Error` with `String(describing:)`, so `description` is that message.
struct NfcError: Error, CustomStringConvertible {
  let code: NfcErrorCode
  let message: String

  init(_ code: NfcErrorCode, _ message: String) {
    self.code = code
    self.message = message
  }

  var description: String {
    return "[nitro-nfc:\(code.rawValue)] \(message)"
  }

  /// The error of the members that exist only on Android, whose handles iOS never creates.
  static func androidOnly(_ member: String) -> NfcError {
    return NfcError(.notSupported, "\(member) is available on Android only.")
  }
}
