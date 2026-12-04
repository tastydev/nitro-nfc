internal import NitroModules

/// NDEF access on iOS. iOS phase TODO: wrap `NFCNDEFTag` with `queryNDEFStatus` (type, size,
/// writability), `readNDEF`, `writeNDEF` and `writeLock`; copy records field by field with
/// `NFCNDEFPayload(format:type:identifier:payload:)`.
final class HybridNdef: HybridNdefSpec {
  var technology: NfcTechnology { return .ndef }
  var isConnected: Bool { return false }
  var type: NdefTagType { return .unknown }
  var maxSize: Double { return 0 }
  var isWritable: Bool { return false }
  var canMakeReadOnly: Bool { return false }
  var cachedMessage: NdefMessage? { return nil }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("Ndef.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("Ndef.close") }
  func readMessage() throws -> any Promise<NdefMessage?> { throw NfcNotImplemented.error("Ndef.readMessage") }
  func writeMessage(message: NdefMessage) throws -> any Promise<Void> { throw NfcNotImplemented.error("Ndef.writeMessage") }
  func makeReadOnly() throws -> any Promise<Bool> { throw NfcNotImplemented.error("Ndef.makeReadOnly") }
}
