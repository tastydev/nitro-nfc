internal import CoreNFC
internal import Foundation
internal import NitroModules

/// MIFARE Ultralight and NTAG access through CoreNFC's `NFCMiFareTag` of the Ultralight family, with
/// `UltralightCommands`.
final class HybridMifareUltralight: HybridMifareUltralightSpec {
  private static let maxPage = 0xFF
  private static let pageSize = 4
  private static let passwordLength = 4

  private let tag: any NFCMiFareTag
  private let io: TechnologyIo
  private let commands: UltralightCommands

  let technology: NfcTechnology = .mifareultralight
  /// CoreNFC cannot tell Ultralight C apart; `getVersion()` identifies the tag.
  let type: MifareUltralightType = .unknown
  /// CoreNFC reports no limit; this is Android's MifareUltralight limit.
  let maxTransceiveLength: Double = 253

  init(tag: any NFCMiFareTag, connection: TagConnection) throws {
    let io = TechnologyIo(.mifareultralight, connection)
    self.tag = tag
    self.io = io
    self.commands = UltralightCommands(tag: tag, maxTransceiveLength: 253)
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

  func readPages(pageOffset: Double) throws -> any Promise<ArrayBuffer> {
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("readPages", promise) { [commands] in
      return ArrayBuffer.copying(try commands.readPages(try NumberArguments.toByte(pageOffset, "The page offset")))
    }
  }

  func writePage(page: Double, data: ArrayBuffer) throws -> any Promise<Void> {
    let bytes = data.copiedData()
    let promise: any Promise<Void> = .pending()
    return io.run("writePage", promise) { [commands] in
      try NumberArguments.requireSize(bytes, Self.pageSize, "A page")
      try commands.writePage(try NumberArguments.toByte(page, "The page"), bytes)
    }
  }

  func readPageRange(firstPage: Double, pageCount: Double) throws -> any Promise<ArrayBuffer> {
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("readPageRange", promise) { [commands] in
      let first = Int(try NumberArguments.toByte(firstPage, "firstPage"))
      let count = try NumberArguments.toInt(pageCount, "pageCount", 0, Self.maxPage + 1 - first)
      return ArrayBuffer.copying(try commands.readPageRange(first, count))
    }
  }

  func getVersion() throws -> any Promise<MifareUltralightVersion> {
    let promise: any Promise<MifareUltralightVersion> = .pending()
    return io.run("getVersion", promise) { [commands] in
      return try MifareUltralightVersion(response: try commands.getVersion())
    }
  }

  func authenticatePassword(password: ArrayBuffer) throws -> any Promise<ArrayBuffer> {
    let bytes = password.copiedData()
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("authenticatePassword", promise) { [commands] in
      try NumberArguments.requireSize(bytes, Self.passwordLength, "The password")
      return ArrayBuffer.copying(try commands.authenticatePassword(bytes))
    }
  }

  func readSignature() throws -> any Promise<ArrayBuffer> {
    let promise: any Promise<ArrayBuffer> = .pending()
    return io.run("readSignature", promise) { [commands] in
      return ArrayBuffer.copying(try commands.readSignature())
    }
  }
}
