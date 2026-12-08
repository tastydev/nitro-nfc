internal import Foundation

extension NfcVSystemInfo {
  /// Decodes a Get System Information response after its flags byte: the info flags, the 8-byte UID,
  /// then DSFID, AFI, memory size and IC reference, each present only when its info flag is set.
  init(response payload: Data) throws {
    let bytes = [UInt8](payload)
    guard bytes.count >= 9 else {
      throw NfcError(.ioFailure, "The system information response is \(bytes.count) bytes, too short.")
    }
    let infoFlags = bytes[0]
    var position = 9
    func next() throws -> Int {
      guard position < bytes.count else {
        throw NfcError(.ioFailure, "The system information response is truncated.")
      }
      defer { position += 1 }
      return Int(bytes[position])
    }
    let dsfId = infoFlags & 0x01 != 0 ? Double(try next()) : nil
    let afi = infoFlags & 0x02 != 0 ? Double(try next()) : nil
    var blockCount: Double?
    var blockSize: Double?
    if infoFlags & 0x04 != 0 {
      blockCount = Double(try next() + 1)
      blockSize = Double((try next() & 0x1F) + 1)
    }
    let icReference = infoFlags & 0x08 != 0 ? Double(try next()) : nil
    self.init(dsfId: dsfId, afi: afi, blockSize: blockSize, blockCount: blockCount, icReference: icReference)
  }
}
