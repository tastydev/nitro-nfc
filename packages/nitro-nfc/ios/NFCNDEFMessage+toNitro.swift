internal import CoreNFC
internal import Foundation
internal import NitroModules

extension NFCNDEFMessage {
  /// Copies a CoreNFC message into a JavaScript message.
  func toNitro() -> NdefMessage {
    return NdefMessage(records: records.map { $0.toNitro() })
  }
}

extension NFCNDEFPayload {
  /// Copies a CoreNFC record into a JavaScript record, reading the type as ISO-8859-1 so every byte
  /// round-trips. The reserved TNF 7 reads as unknown, like Android's parser.
  func toNitro() -> NdefRecord {
    return NdefRecord(
      tnf: NdefTypeNameFormat(rawValue: Int32(typeNameFormat.rawValue)) ?? .unknown,
      type: String(data: type, encoding: .isoLatin1) ?? "",
      id: ArrayBuffer.copying(identifier),
      payload: ArrayBuffer.copying(payload)
    )
  }
}
