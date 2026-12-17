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

  func connect() throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.connect") }
  func close() throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.close") }
  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> { throw NfcError.androidOnly("MifareClassic.transceive") }
  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> { throw NfcError.androidOnly("MifareClassic.transceiveMany") }
  func getBlockCountInSector(sector: Double) throws -> Double { throw NfcError.androidOnly("MifareClassic.getBlockCountInSector") }
  func sectorToBlock(sector: Double) throws -> Double { throw NfcError.androidOnly("MifareClassic.sectorToBlock") }
  func blockToSector(block: Double) throws -> Double { throw NfcError.androidOnly("MifareClassic.blockToSector") }
  func authenticateSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType) throws -> any Promise<Bool> {
    throw NfcError.androidOnly("MifareClassic.authenticateSector")
  }
  func readBlock(block: Double) throws -> any Promise<ArrayBuffer> { throw NfcError.androidOnly("MifareClassic.readBlock") }
  func writeBlock(block: Double, data: ArrayBuffer) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.writeBlock") }
  func increment(block: Double, value: Double) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.increment") }
  func decrement(block: Double, value: Double) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.decrement") }
  func transfer(block: Double) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.transfer") }
  func restore(block: Double) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.restore") }
  func readSector(sector: Double, key: ArrayBuffer, keyType: MifareClassicKeyType) throws -> any Promise<ArrayBuffer> {
    throw NfcError.androidOnly("MifareClassic.readSector")
  }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcError.androidOnly("MifareClassic.setTimeout") }
}
