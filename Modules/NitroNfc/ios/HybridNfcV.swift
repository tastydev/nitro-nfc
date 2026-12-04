internal import NitroModules

/// ISO 15693 access on iOS. iOS phase TODO: `sendRequest` maps to
/// `NFCISO15693Tag.sendRequest(requestFlags:commandCode:data:)`; verify whether iOS inserts the UID for
/// the Address flag. `readBlocks`, `writeBlock` and `getSystemInfo` map to `readMultipleBlocks`,
/// `writeSingleBlock` and `getSystemInfo`. `icManufacturerCode` comes from the tag.
final class HybridNfcV: HybridNfcVSpec {
  var technology: NfcTechnology { return .nfcv }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var dsfId: Double? { return nil }
  var responseFlags: Double? { return nil }
  var icManufacturerCode: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcV.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcV.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("NfcV.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> { throw NfcNotImplemented.error("NfcV.transceiveMany") }
  func sendRequest(request: NfcVRequest) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("NfcV.sendRequest") }
  func readBlocks(firstBlock: Double, count: Double) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("NfcV.readBlocks") }
  func writeBlock(block: Double, data: ArrayBuffer) throws -> any Promise<Void> { throw NfcNotImplemented.error("NfcV.writeBlock") }
  func getSystemInfo() throws -> any Promise<NfcVSystemInfo> { throw NfcNotImplemented.error("NfcV.getSystemInfo") }
}
