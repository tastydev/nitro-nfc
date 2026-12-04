internal import NitroModules

/// The error the iOS stubs throw until the CoreNFC implementation lands. JavaScript reads its
/// `[nitro-nfc:not-implemented]` prefix with `getNfcErrorCode`.
enum NfcNotImplemented {
  static func error(_ member: String) -> RuntimeError {
    return RuntimeError("[nitro-nfc:not-implemented] \(member) is not implemented on iOS yet.")
  }
}
