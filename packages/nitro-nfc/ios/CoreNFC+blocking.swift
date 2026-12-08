internal import CoreNFC
internal import Foundation

// Blocking forms of the CoreNFC tag commands, for the I/O queue. Their errors are CoreNFC's; the
// technology handles map them with `NfcError.fromPlatformError` under their own operation names.

extension NFCMiFareTag {
  func sendMiFareCommandBlocking(_ packet: Data) throws -> Data {
    return try NfcIoQueue.blocking("sendMiFareCommand") { complete in
      sendMiFareCommand(commandPacket: packet) { response, error in
        complete(error.map { .failure($0) } ?? .success(response))
      }
    }
  }

  func sendMiFareISO7816CommandBlocking(_ apdu: NFCISO7816APDU) throws -> ApduReply {
    return try NfcIoQueue.blocking("sendMiFareISO7816Command") { complete in
      sendMiFareISO7816Command(apdu) { data, sw1, sw2, error in
        complete(error.map { .failure($0) } ?? .success(ApduReply(data: data, sw1: sw1, sw2: sw2)))
      }
    }
  }
}

extension NFCISO7816Tag {
  func sendCommandBlocking(_ apdu: NFCISO7816APDU) throws -> ApduReply {
    return try NfcIoQueue.blocking("sendCommand") { complete in
      sendCommand(apdu: apdu) { data, sw1, sw2, error in
        complete(error.map { .failure($0) } ?? .success(ApduReply(data: data, sw1: sw1, sw2: sw2)))
      }
    }
  }
}

extension NFCFeliCaTag {
  func sendFeliCaCommandBlocking(_ packet: Data) throws -> Data {
    return try NfcIoQueue.blocking("sendFeliCaCommand") { complete in
      sendFeliCaCommand(commandPacket: packet) { response, error in
        complete(error.map { .failure($0) } ?? .success(response))
      }
    }
  }
}

extension NFCISO15693Tag {
  /// Sends a raw ISO 15693 frame (flags, command code, parameters) with `sendRequest`, which sends
  /// them verbatim, and returns the raw response starting with its flags byte. CoreNFC reports a tag
  /// error response as an error; it comes back as the frame the tag sent, `[0x01, code]`, as on Android.
  func transceiveBlocking(_ frame: Data) throws -> Data {
    let bytes = [UInt8](frame)
    guard bytes.count >= 2 else {
      throw NfcError(.invalidArgument, "An ISO 15693 frame needs at least its flags and command bytes.")
    }
    let parameters = Data(bytes[2...])
    do {
      let (flags, data) = try NfcIoQueue.blocking("sendRequest") { complete in
        sendRequest(requestFlags: Int(bytes[0]), commandCode: Int(bytes[1]), data: parameters) { result in
          complete(result.map { ($0.0, $0.1) }.mapError { $0 as any Error })
        }
      }
      return Data([flags.rawValue]) + (data ?? Data())
    } catch {
      let nsError = error as NSError
      if nsError.domain == NFCErrorDomain, let code = nsError.userInfo[NFCISO15693TagResponseErrorKey] as? NSNumber {
        return Data([0x01, code.uint8Value])
      }
      throw error
    }
  }
}

extension NFCNDEFTag {
  func queryNDEFStatusBlocking() throws -> (status: NFCNDEFStatus, capacity: Int) {
    return try NfcIoQueue.blocking("queryNDEFStatus") { complete in
      queryNDEFStatus { status, capacity, error in
        complete(error.map { .failure($0) } ?? .success((status: status, capacity: Int(capacity))))
      }
    }
  }

  /// Reads the NDEF message, or returns `nil` for a tag without one.
  func readNDEFBlocking() throws -> NFCNDEFMessage? {
    do {
      let message: NFCNDEFMessage? = try NfcIoQueue.blocking("readNDEF") { complete in
        readNDEF { message, error in
          complete(error.map { .failure($0) } ?? .success(message))
        }
      }
      guard let message, !message.records.isEmpty else { return nil }
      return message
    } catch where NfcError.isZeroLengthMessage(error) {
      return nil
    }
  }

  func writeNDEFBlocking(_ message: NFCNDEFMessage) throws {
    try NfcIoQueue.blocking("writeNDEF") { complete in
      writeNDEF(message) { error in complete(Result(error: error)) }
    }
  }

  func writeLockBlocking() throws {
    try NfcIoQueue.blocking("writeLock") { complete in
      writeLock { error in complete(Result(error: error)) }
    }
  }
}

/// The parts of a response APDU, as CoreNFC returns them.
struct ApduReply {
  let data: Data
  let sw1: UInt8
  let sw2: UInt8
}
