internal import CoreNFC
internal import Foundation

/// NTAG and MIFARE Ultralight commands over CoreNFC's `sendMiFareCommand`. Runs on the I/O queue.
///
/// A NAK or an unsupported command leaves the tag halted. Android reconnects to wake it, but CoreNFC
/// cannot: connecting to the tag that is already connected has no effect. So nothing here sends a
/// command the tag may reject unless the app asked for it, and such failures tell the app to restart
/// polling.
final class UltralightCommands {
  private static let getVersionCommand: UInt8 = 0x60
  private static let readCommand: UInt8 = 0x30
  private static let fastReadCommand: UInt8 = 0x3A
  private static let writeCommand: UInt8 = 0xA2
  private static let pwdAuthCommand: UInt8 = 0x1B
  private static let readSigCommand: UInt8 = 0x3C
  private static let ack: UInt8 = 0x0A
  private static let pageSize = 4
  private static let pagesPerRead = 4
  private static let packLength = 2
  private static let maxFastReadPages = 60
  private static let ntagProductType: UInt8 = 0x04
  private static let ultralightProductType: UInt8 = 0x03

  private static let rediscoverHint =
    "iOS cannot wake a tag after a rejected command; call restartPolling() and discover it again before more I/O."

  private let tag: any NFCMiFareTag
  private let maxTransceiveLength: Int
  /// Whether FAST_READ works, as the app's last successful GET_VERSION showed. GET_VERSION halts the
  /// original Ultralight and Ultralight C, so `readPageRange` never sends it on its own.
  private var supportsFastRead = false

  init(tag: any NFCMiFareTag, maxTransceiveLength: Int) {
    self.tag = tag
    self.maxTransceiveLength = maxTransceiveLength
  }

  func getVersion() throws -> Data {
    let version: [UInt8]
    do {
      version = [UInt8](try exchange(Data([Self.getVersionCommand])))
    } catch where !NfcError.isTagGone(error) {
      let reason = (error as? NfcError)?.message ?? "\(error)"
      throw NfcError(.ioFailure, "The tag rejected GET_VERSION (\(reason)). \(Self.rediscoverHint)")
    }
    // NTAG (product type 0x04) and Ultralight EV1 (0x03) implement FAST_READ.
    supportsFastRead = version.count >= 8 && (version[2] == Self.ntagProductType || version[2] == Self.ultralightProductType)
    return Data(version)
  }

  func authenticatePassword(_ password: Data) throws -> Data {
    let response: Data
    do {
      response = try exchange(Data([Self.pwdAuthCommand]) + password)
    } catch where !NfcError.isTagGone(error) {
      throw NfcError(.authenticationFailed, "The tag rejected the password. \(Self.rediscoverHint)")
    }
    guard response.count == Self.packLength else {
      throw NfcError(.authenticationFailed, "The tag answered PWD_AUTH with \(response.count) bytes instead of a PACK.")
    }
    return response
  }

  func readSignature() throws -> Data {
    return try exchange(Data([Self.readSigCommand, 0x00]))
  }

  /// READ (0x30): 4 pages starting at `page`, wrapping at the end of memory.
  func readPages(_ page: UInt8) throws -> Data {
    let response = try exchange(Data([Self.readCommand, page]))
    guard response.count >= Self.pagesPerRead * Self.pageSize else {
      throw NfcError(.ioFailure, "READ returned \(response.count) bytes instead of 16.")
    }
    return response.prefix(Self.pagesPerRead * Self.pageSize)
  }

  /// WRITE (0xA2) of one page. The tag answers with a 4-bit ACK.
  func writePage(_ page: UInt8, _ data: Data) throws {
    _ = try exchange(Data([Self.writeCommand, page]) + data)
  }

  /// Uses FAST_READ once `getVersion` identified NTAG or Ultralight EV1, otherwise READ.
  func readPageRange(_ firstPage: Int, _ pageCount: Int) throws -> Data {
    if pageCount == 0 { return Data() }
    return try supportsFastRead ? fastRead(firstPage, pageCount) : read(firstPage, pageCount)
  }

  /// One radio exchange, timed for `Nfc.addOnIoTimingListener`. A 4-bit NAK, which CoreNFC returns
  /// as one byte whose low nibble is not the ACK 0xA, becomes an `io-failure`.
  private func exchange(_ frame: Data) throws -> Data {
    let response = try IoTimingRecorder.frame { try tag.sendMiFareCommandBlocking(frame) }
    if response.count == 1 && response[response.startIndex] & 0x0F != Self.ack {
      let code = String(format: "0x%X", response[response.startIndex])
      throw NfcError(.ioFailure, "The tag answered command \(String(format: "0x%02X", frame[frame.startIndex])) with NAK \(code).")
    }
    return response
  }

  private func fastRead(_ firstPage: Int, _ pageCount: Int) throws -> Data {
    let pagesPerRequest = max(1, min(Self.maxFastReadPages, (maxTransceiveLength - 2) / Self.pageSize))
    var output = Data()
    var page = firstPage
    let lastPage = firstPage + pageCount - 1
    while page <= lastPage {
      let end = min(lastPage, page + pagesPerRequest - 1)
      let response = try exchange(Data([Self.fastReadCommand, UInt8(page), UInt8(end)]))
      // A short or long answer, such as a 4-bit ACK, would shift every later page in the result.
      let expected = (end - page + 1) * Self.pageSize
      guard response.count == expected else {
        throw NfcError(.ioFailure, "FAST_READ returned \(response.count) bytes instead of \(expected).")
      }
      output.append(response)
      page = end + 1
    }
    return output
  }

  private func read(_ firstPage: Int, _ pageCount: Int) throws -> Data {
    var output = Data()
    var page = firstPage
    let endPage = firstPage + pageCount
    while page < endPage {
      // READ returns 4 pages; keep only the ones still needed.
      let pages = try readPages(UInt8(page))
      let needed = min(Self.pagesPerRead, endPage - page)
      output.append(pages.prefix(needed * Self.pageSize))
      page += needed
    }
    return output
  }
}
