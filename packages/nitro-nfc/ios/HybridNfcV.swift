internal import CoreNFC
internal import Foundation
internal import NitroModules

/// ISO 15693 access through CoreNFC's `NFCISO15693Tag`. Raw frames go through `sendRequest`, which
/// sends them verbatim; the block helpers in `NfcVCommands` build on it.
final class HybridNfcV: HybridNfcVSpec {
  private static let maxBlock = 0xFFFF
  /// `sendRequest` frames may not exceed 256 bytes.
  private static let maxFrameLength = 256

  private let tag: any NFCISO15693Tag
  private let uid: Data
  private let io: TechnologyIo
  private let blockCommands: NfcVCommands

  let technology: NfcTechnology = .nfcv
  /// iOS does not report the discovery response; use `getSystemInfo()`.
  let dsfId: Double? = nil
  let responseFlags: Double? = nil
  let icManufacturerCode: Double
  let maxTransceiveLength = Double(maxFrameLength)

  /// - Parameter uid: The tag UID least significant byte first, as Android reports it.
  init(tag: any NFCISO15693Tag, uid: Data, connection: TagConnection) throws {
    self.tag = tag
    self.uid = uid
    self.io = TechnologyIo(.nfcv, connection)
    self.blockCommands = NfcVCommands(uid: uid) { [tag] frame in try tag.transceiveBlocking(frame) }
    self.icManufacturerCode = Double(tag.icManufacturerCode)
    try super.init()
  }

  var isConnected: Bool { return io.isConnected }

  func connect() throws -> any Promise<Void> { return io.connect() }

  func close() throws -> any Promise<Void> { return io.close() }

  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> {
    return io.transceive(data, timingId: timingId) { [tag] frame in try tag.transceiveBlocking(frame) }
  }

  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> {
    return io.transceiveMany(commands, timingId: timingId) { [tag] frame in try tag.transceiveBlocking(frame) }
  }

  func sendRequest(request: NfcVRequest) throws -> any Promise<ArrayBuffer> {
    let frame: Data
    do {
      frame = try request.toFrame(uid: uid)
    } catch {
      return .rejected(with: error)
    }
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("sendRequest", promise) { [tag] in
      return ArrayBuffer.copying(try IoTimingRecorder.frame { try tag.transceiveBlocking(frame) })
    }
  }

  func readBlocks(firstBlock: Double, count: Double) throws -> any Promise<ArrayBuffer> {
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("readBlocks", promise) { [blockCommands] in
      let first = try NumberArguments.toInt(firstBlock, "firstBlock", 0, Self.maxBlock)
      let blocks = try NumberArguments.toInt(count, "count", 0, Self.maxBlock + 1 - first)
      return ArrayBuffer.copying(try blockCommands.readBlocks(first, blocks))
    }
  }

  func writeBlock(block: Double, data: ArrayBuffer) throws -> any Promise<Void> {
    let bytes = data.copiedData()
    let promise: any Promise<Void> = .pending()
    return io.run("writeBlock", promise) { [blockCommands] in
      try blockCommands.writeBlock(try NumberArguments.toInt(block, "block", 0, Self.maxBlock), bytes)
    }
  }

  func getSystemInfo() throws -> any Promise<NfcVSystemInfo> {
    let promise: any Promise<NfcVSystemInfo> = .pending()
    return io.run("getSystemInfo", promise) { [blockCommands] in
      return try NfcVSystemInfo(response: try blockCommands.getSystemInfo())
    }
  }
}
