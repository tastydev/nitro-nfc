internal import CoreNFC
internal import Foundation
internal import NitroModules

/// FeliCa access through CoreNFC's `NFCFeliCaTag`. `sendFeliCaCommand` adds the length byte and CRC
/// itself, so packets cross the API without the length byte, as on Android.
final class HybridNfcF: HybridNfcFSpec {
  private static let maxPacketLength = 254

  private let tag: any NFCFeliCaTag
  private let io: TechnologyIo

  let technology: NfcTechnology = .nfcf
  let systemCode: ArrayBuffer
  /// CoreNFC does not expose the PMm.
  let manufacturer: ArrayBuffer? = nil
  let maxTransceiveLength = Double(maxPacketLength)

  init(tag: any NFCFeliCaTag, connection: TagConnection) throws {
    self.tag = tag
    self.io = TechnologyIo(.nfcf, connection)
    self.systemCode = ArrayBuffer.copying(tag.currentSystemCode)
    try super.init()
  }

  var isConnected: Bool { return io.isConnected }
  var timeout: Double { return io.timeoutMs }

  func connect() throws -> any Promise<Void> { return io.connect() }

  func close() throws -> any Promise<Void> { return io.close() }

  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { return io.setTimeout(timeoutMs) }

  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> {
    return io.transceive(data, timingId: timingId) { [tag] packet in try Self.send(packet, tag) }
  }

  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> {
    return io.transceiveMany(commands, timingId: timingId) { [tag] packet in try Self.send(packet, tag) }
  }

  private static func send(_ packet: Data, _ tag: any NFCFeliCaTag) throws -> Data {
    guard !packet.isEmpty, packet.count <= maxPacketLength else {
      throw NfcError(.invalidArgument, "A FeliCa packet must be 1 to \(maxPacketLength) bytes.")
    }
    return try tag.sendFeliCaCommandBlocking(packet)
  }
}
