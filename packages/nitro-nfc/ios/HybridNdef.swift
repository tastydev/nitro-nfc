internal import CoreNFC
internal import NitroModules

/// NDEF access through CoreNFC's `NFCNDEFTag`. The synchronous properties come from the NDEF status
/// read on discovery.
final class HybridNdef: HybridNdefSpec {
  private let tag: any NFCNDEFTag
  private let io: TechnologyIo
  private let discovery: NdefDiscovery

  let technology: NfcTechnology = .ndef
  let type: NdefTagType

  init(tag: any NFCNDEFTag, type: NdefTagType, discovery: NdefDiscovery, connection: TagConnection) throws {
    self.tag = tag
    self.io = TechnologyIo(.ndef, connection)
    self.type = type
    self.discovery = discovery
    try super.init()
  }

  var isConnected: Bool { return io.isConnected }
  var maxSize: Double { return Double(discovery.capacity) }
  var isWritable: Bool { return discovery.status == .readWrite }
  /// CoreNFC offers `writeLock` for every writable NDEF tag.
  var canMakeReadOnly: Bool { return isWritable }
  var cachedMessage: NdefMessage? { return discovery.message }

  func connect() throws -> any Promise<Void> { return io.connect() }

  func close() throws -> any Promise<Void> { return io.close() }

  func readMessage() throws -> any Promise<NdefMessage?> {
    let promise: any Promise<NdefMessage?> = .pending()
    return io.run("readMessage", promise) { [tag] in
      return try tag.readNDEFBlocking()?.toNitro()
    }
  }

  func writeMessage(message: NdefMessage) throws -> any Promise<Void> {
    let platformMessage: NFCNDEFMessage
    do {
      platformMessage = try message.toPlatform()
    } catch {
      return .rejected(with: error)
    }
    if !isWritable {
      return .rejected(with: NfcError(.notWritable, "This tag is read-only."))
    }
    let size = Int(platformMessage.length)
    if size > discovery.capacity {
      return .rejected(with: NfcError(.messageTooLarge, "The message needs \(size) bytes, but the tag holds \(discovery.capacity)."))
    }
    let promise: any Promise<Void> = .pending()
    return io.run("writeMessage", promise) { [tag] in
      try tag.writeNDEFBlocking(platformMessage)
    }
  }

  func makeReadOnly() throws -> any Promise<Bool> {
    let promise: any Promise<Bool> = .pending()
    return io.run("makeReadOnly", promise) { [tag] in
      do {
        try tag.writeLockBlocking()
        return true
      } catch where !NfcError.isTagGone(error) && NfcError.fromPlatformError(error, operation: "").code != .notConnected {
        // The tag refused the lock.
        return false
      }
    }
  }
}
