internal import NitroModules

/// FeliCa access on iOS. iOS phase TODO: `transceive` maps to `NFCFeliCaTag.sendFeliCaCommand`, which
/// already takes packets without the length byte. Verify that on a device. `systemCode` comes from
/// `currentSystemCode`; `manufacturer` stays `nil`.
final class HybridNfcF: HybridNfcFSpec {
  var technology: NfcTechnology { return .nfcf }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var systemCode: ArrayBuffer { return ArrayBuffer.empty() }
  var manufacturer: ArrayBuffer? { return nil }
  var timeout: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcF.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcF.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("NfcF.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> { throw NfcNotImplemented.error("NfcF.transceiveMany") }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcF.setTimeout") }
}
