internal import NitroModules

/// Android only: `NfcTag.getNdefFormatable()` always returns `nil` on iOS, so this is never created.
final class HybridNdefFormatable: HybridNdefFormatableSpec {
  var technology: NfcTechnology { return .ndefformatable }
  var isConnected: Bool { return false }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("NdefFormatable.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("NdefFormatable.close") }
  func format(message: NdefMessage) throws -> any Promise<Void> { throw NfcNotImplemented.error("NdefFormatable.format") }
  func formatReadOnly(message: NdefMessage) throws -> any Promise<Void> { throw NfcNotImplemented.error("NdefFormatable.formatReadOnly") }
}
