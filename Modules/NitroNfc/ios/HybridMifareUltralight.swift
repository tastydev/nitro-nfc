internal import NitroModules

/// MIFARE Ultralight and NTAG access on iOS. iOS phase TODO: wrap `NFCMiFareTag` of the `.ultralight`
/// family and send READ 0x30, WRITE 0xA2, FAST_READ 0x3A, GET_VERSION 0x60, PWD_AUTH 0x1B and
/// READ_SIG 0x3C with `sendMiFareCommand`, mirroring the Android `UltralightCommands`.
final class HybridMifareUltralight: HybridMifareUltralightSpec {
  var technology: NfcTechnology { return .mifareultralight }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var type: MifareUltralightType { return .unknown }
  var timeout: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareUltralight.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareUltralight.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("MifareUltralight.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> {
    throw NfcNotImplemented.error("MifareUltralight.transceiveMany")
  }
  func readPages(pageOffset: Double) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("MifareUltralight.readPages") }
  func writePage(page: Double, data: ArrayBuffer) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareUltralight.writePage") }
  func readPageRange(firstPage: Double, pageCount: Double) throws -> any Promise<ArrayBuffer> {
    throw NfcNotImplemented.error("MifareUltralight.readPageRange")
  }
  func getVersion() throws -> any Promise<MifareUltralightVersion> { throw NfcNotImplemented.error("MifareUltralight.getVersion") }
  func authenticatePassword(password: ArrayBuffer) throws -> any Promise<ArrayBuffer> {
    throw NfcNotImplemented.error("MifareUltralight.authenticatePassword")
  }
  func readSignature() throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("MifareUltralight.readSignature") }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareUltralight.setTimeout") }
}
