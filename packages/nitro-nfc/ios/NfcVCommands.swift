internal import Foundation

/// ISO 15693 block commands in addressed, high-data-rate mode. Block numbers above 255 use the
/// extended commands of ISO 15693-3:2009. A byte-for-byte port of the Android `NfcVCommands`, over
/// raw frames that `NFCISO15693Tag.sendRequest` sends verbatim. Runs on the I/O queue.
final class NfcVCommands {
  /// High data rate plus addressed mode.
  static let requestFlags: UInt8 = 0x22
  static let flagAddress: UInt8 = 0x20
  private static let flagError: UInt8 = 0x01
  private static let maxShortBlock = 0xFF
  private static let maxBlocksPerRead = 16
  private static let readSingle: UInt8 = 0x20
  private static let writeSingle: UInt8 = 0x21
  private static let readMultiple: UInt8 = 0x23
  private static let getSystemInfoCommand: UInt8 = 0x2B
  private static let extReadSingle: UInt8 = 0x30
  private static let extWriteSingle: UInt8 = 0x31
  private static let extReadMultiple: UInt8 = 0x33

  private let transceive: (Data) throws -> Data
  private let uid: Data

  /// - Parameters:
  ///   - transceive: Sends one raw frame and returns the raw response.
  ///   - uid: The tag UID least significant byte first, the order addressed frames carry it in.
  init(uid: Data, transceive: @escaping (Data) throws -> Data) {
    self.uid = uid
    self.transceive = transceive
  }

  /// Reads blocks in multi-block requests, falling back to single-block reads when the tag rejects them.
  func readBlocks(_ firstBlock: Int, _ count: Int) throws -> Data {
    var output = Data()
    var block = firstBlock
    var remaining = count
    var multipleSupported = true
    while remaining > 0 {
      if multipleSupported {
        let blocks = min(remaining, Self.maxBlocksPerRead)
        if let data = try tryReadMultiple(block, blocks) {
          output.append(data)
          block += blocks
          remaining -= blocks
          continue
        }
        multipleSupported = false
      }
      output.append(try payloadOf(try exchange(readSingleFrame(block)), "readBlocks"))
      block += 1
      remaining -= 1
    }
    return output
  }

  func writeBlock(_ block: Int, _ data: Data) throws {
    let command = block > Self.maxShortBlock ? Self.extWriteSingle : Self.writeSingle
    _ = try payloadOf(try exchange(frame(command, blockNumber(block) + data)), "writeBlock")
  }

  /// Returns the response after its flags byte.
  func getSystemInfo() throws -> Data {
    return try payloadOf(try exchange(frame(Self.getSystemInfoCommand, Data())), "getSystemInfo")
  }

  private func tryReadMultiple(_ block: Int, _ blocks: Int) throws -> Data? {
    let lastBlock = block + blocks - 1
    let parameters: Data
    let command: UInt8
    if lastBlock > Self.maxShortBlock {
      parameters = blockNumber(block, extended: true) + Data([UInt8((blocks - 1) & 0xFF), UInt8((blocks - 1) >> 8)])
      command = Self.extReadMultiple
    } else {
      parameters = Data([UInt8(block), UInt8(blocks - 1)])
      command = Self.readMultiple
    }
    let response: Data
    do {
      response = try exchange(frame(command, parameters))
    } catch where !NfcError.isTagGone(error) {
      // Tags without multi-block reads stay silent, which CoreNFC reports as a failed request.
      return nil
    }
    guard let flags = response.first, flags & Self.flagError == 0 else { return nil }
    return response.dropFirst()
  }

  /// One radio exchange, timed for `Nfc.addOnIoTimingListener`.
  private func exchange(_ frame: Data) throws -> Data {
    return try IoTimingRecorder.frame { try transceive(frame) }
  }

  private func readSingleFrame(_ block: Int) -> Data {
    let command = block > Self.maxShortBlock ? Self.extReadSingle : Self.readSingle
    return frame(command, blockNumber(block))
  }

  private func blockNumber(_ block: Int, extended: Bool? = nil) -> Data {
    let isExtended = extended ?? (block > Self.maxShortBlock)
    return isExtended ? Data([UInt8(block & 0xFF), UInt8(block >> 8)]) : Data([UInt8(block)])
  }

  private func frame(_ command: UInt8, _ parameters: Data) -> Data {
    return Data([Self.requestFlags, command]) + uid + parameters
  }

  private func payloadOf(_ response: Data, _ operation: String) throws -> Data {
    guard let flags = response.first else {
      throw NfcError(.ioFailure, "\(operation) got an empty response.")
    }
    if flags & Self.flagError != 0 {
      let code = response.count > 1 ? String(format: "0x%02X", response[response.startIndex + 1]) : "unknown"
      throw NfcError(.ioFailure, "\(operation) failed with ISO 15693 error \(code).")
    }
    return Data(response.dropFirst())
  }
}
