internal import CoreNFC
internal import Foundation
internal import NitroModules

extension NdefMessage {
  /// Copies a JavaScript message into CoreNFC. Call on the JavaScript thread, which owns the buffers.
  /// Throws an `invalid-argument` `NfcError` for a message or record Android would also reject.
  func toPlatform() throws -> NFCNDEFMessage {
    guard !records.isEmpty else {
      throw NfcError(.invalidArgument, "An NDEF message needs at least one record.")
    }
    return NFCNDEFMessage(records: try records.map { try $0.toPlatform() })
  }
}

extension NdefRecord {
  /// Copies a JavaScript record into CoreNFC, writing the type back as ISO-8859-1 bytes.
  func toPlatform() throws -> NFCNDEFPayload {
    guard let typeBytes = type.data(using: .isoLatin1, allowLossyConversion: false) else {
      throw NfcError(.invalidArgument, "The record type contains a character outside ISO-8859-1.")
    }
    let identifier = id.copiedData()
    let payload = payload.copiedData()
    // The same checks as Android's `NdefRecord` constructor.
    switch tnf {
    case .empty where !typeBytes.isEmpty || !identifier.isEmpty || !payload.isEmpty:
      throw NfcError(.invalidArgument, "An empty record must have no type, id or payload.")
    case .unknown where !typeBytes.isEmpty:
      throw NfcError(.invalidArgument, "A record of unknown type must have an empty type.")
    case .unchanged:
      throw NfcError(.invalidArgument, "TNF unchanged is only valid inside chunked records.")
    default:
      break
    }
    guard let format = NFCTypeNameFormat(rawValue: UInt8(tnf.rawValue)) else {
      throw NfcError(.invalidArgument, "The record has an unknown type name format.")
    }
    return NFCNDEFPayload(format: format, type: typeBytes, identifier: identifier, payload: payload)
  }
}
