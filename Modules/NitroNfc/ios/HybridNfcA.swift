internal import NitroModules

/// ISO 14443-3A access on iOS. iOS phase TODO: `transceive` maps to `NFCMiFareTag.sendMiFareCommand`;
/// `atqa` and `sak` stay `nil` because CoreNFC does not expose them.
final class HybridNfcA: HybridNfcASpec {
  var technology: NfcTechnology { return .nfca }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var atqa: ArrayBuffer? { return nil }
  var sak: Double? { return nil }
  var timeout: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcA.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcA.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("NfcA.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> { throw NfcNotImplemented.error("NfcA.transceiveMany") }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcA.setTimeout") }
}
