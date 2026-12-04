internal import NitroModules

/// Android only: CoreNFC cannot read MIFARE Classic, so `NfcTag.getMifareClassic()` always returns
/// `nil` on iOS and this is never created.
final class HybridMifareClassic: HybridMifareClassicSpec {
  var technology: NfcTechnology { return .mifareclassic }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var type: MifareClassicType { return .unknown }
  var size: Double { return 0 }
  var sectorCount: Double { return 0 }
  var blockCount: Double { return 0 }
  var timeout: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("MifareClassic.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> { throw NfcNotImplemented.error("MifareClassic.transceiveMany") }
  func getBlockCountInSector(sector: Double) throws -> Double { throw NfcNotImplemented.error("MifareClassic.getBlockCountInSector") }
  func sectorToBlock(sector: Double) throws -> Double { throw NfcNotImplemented.error("MifareClassic.sectorToBlock") }
  func blockToSector(block: Double) throws -> Double { throw NfcNotImplemented.error("MifareClassic.blockToSector") }
  func authenticateSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType) throws -> any Promise<Bool> {
    throw NfcNotImplemented.error("MifareClassic.authenticateSector")
  }
  func readBlock(block: Double) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("MifareClassic.readBlock") }
  func writeBlock(block: Double, data: ArrayBuffer) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.writeBlock") }
  func increment(block: Double, value: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.increment") }
  func decrement(block: Double, value: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.decrement") }
  func transfer(block: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.transfer") }
  func restore(block: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.restore") }
  func readSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType) throws -> any Promise<ArrayBuffer> {
    throw NfcNotImplemented.error("MifareClassic.readSector")
  }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("MifareClassic.setTimeout") }
}
