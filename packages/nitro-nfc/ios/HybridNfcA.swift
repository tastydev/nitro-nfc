internal import CoreNFC
internal import NitroModules

/// ISO 14443-3A access through CoreNFC's `NFCMiFareTag.sendMiFareCommand`, which adds the CRC.
final class HybridNfcA: HybridNfcASpec {
  private let tag: any NFCMiFareTag
  private let io: TechnologyIo

  let technology: NfcTechnology = .nfca
  /// CoreNFC does not expose ATQA or SAK.
  let atqa: ArrayBuffer? = nil
  let sak: Double? = nil
  /// CoreNFC reports no limit; this is Android's NfcA limit.
  let maxTransceiveLength: Double = 253

  init(tag: any NFCMiFareTag, connection: TagConnection) throws {
    self.tag = tag
    self.io = TechnologyIo(.nfca, connection)
    try super.init()
  }

  var isConnected: Bool { return io.isConnected }
  var timeout: Double { return io.timeoutMs }

  func connect() throws -> any Promise<Void> { return io.connect() }

  func close() throws -> any Promise<Void> { return io.close() }

  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { return io.setTimeout(timeoutMs) }

  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> {
    return io.transceive(data, timingId: timingId) { [tag] frame in try tag.sendMiFareCommandBlocking(frame) }
  }

  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> {
    return io.transceiveMany(commands, timingId: timingId) { [tag] frame in try tag.sendMiFareCommandBlocking(frame) }
  }
}
