internal import CoreNFC
internal import Foundation
internal import NitroModules

/// ISO-DEP access through CoreNFC's `NFCISO7816Tag`, or `NFCMiFareTag` for DESFire and Plus cards.
final class HybridIsoDep: HybridIsoDepSpec {
  /// The largest extended-length APDU `NFCISO7816APDU` encodes: header, 3-byte Lc, 65535 data bytes
  /// and 2-byte Le. CoreNFC reports no limit of its own.
  private static let maxExtendedApduLength = 4 + 3 + ApduFrame.maxExtendedData + 2
  /// The largest short APDU: header, Lc, 255 data bytes and Le.
  private static let maxShortApduLength = 4 + 1 + 255 + 1

  private let transport: IsoDepTransport
  private let io: TechnologyIo

  let technology: NfcTechnology = .isodep
  let historicalBytes: ArrayBuffer?
  /// iOS does not expose it.
  let hiLayerResponse: ArrayBuffer? = nil
  let applicationData: ArrayBuffer?
  let initialSelectedAid: String?
  let isExtendedLengthApduSupported: Bool
  let maxTransceiveLength: Double

  init(transport: IsoDepTransport, connection: TagConnection) throws {
    self.transport = transport
    self.io = TechnologyIo(.isodep, connection)
    self.historicalBytes = transport.historicalBytes.map { ArrayBuffer.copying($0) }
    self.applicationData = transport.applicationData.map { ArrayBuffer.copying($0) }
    self.initialSelectedAid = transport.initialSelectedAid
    self.isExtendedLengthApduSupported = transport.supportsExtendedLength
    self.maxTransceiveLength = Double(transport.supportsExtendedLength ? Self.maxExtendedApduLength : Self.maxShortApduLength)
    try super.init()
  }

  var isConnected: Bool { return io.isConnected }
  var timeout: Double { return io.timeoutMs }

  func connect() throws -> any Promise<Void> { return io.connect() }

  func close() throws -> any Promise<Void> { return io.close() }

  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { return io.setTimeout(timeoutMs) }

  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> {
    return io.transceive(data, timingId: timingId) { [transport] frame in try Self.transceive(frame, transport) }
  }

  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> {
    return io.transceiveMany(commands, timingId: timingId) { [transport] frame in try Self.transceive(frame, transport) }
  }

  func sendApdu(command: ApduCommand) throws -> any Promise<ApduResponse> {
    let frame: ApduFrame
    do {
      frame = try ApduFrame(command)
    } catch {
      return .rejected(with: error)
    }
    let promise: any Promise<ApduResponse> = .pending()
    return io.run("sendApdu", promise) { [transport, io] in
      return try ApduExchange.send(frame, requireConnected: { try io.connection.requireConnected(io) }) { request in
        try IoTimingRecorder.frame { try transport.send(request.toPlatform()) }
      }
    }
  }

  /// Sends a raw APDU and returns the response data followed by SW1 and SW2, as Android does.
  private static func transceive(_ frame: Data, _ transport: IsoDepTransport) throws -> Data {
    guard let apdu = NFCISO7816APDU(data: frame) else {
      throw NfcError(.invalidArgument, "The frame is not a valid ISO 7816-4 command APDU.")
    }
    let reply = try transport.send(apdu)
    return reply.data + Data([reply.sw1, reply.sw2])
  }
}
