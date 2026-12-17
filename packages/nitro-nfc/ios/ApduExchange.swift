internal import Foundation
internal import NitroModules

/// Sends one APDU and follows the ISO 7816-4 status words that ask for another exchange, without
/// returning to JavaScript in between:
/// - `61xx`: more data is available, fetched with GET RESPONSE on the command's logical channel.
///   For a CLA without an ISO 7816-4 channel encoding the `61xx` is returned, so the caller decides.
/// - `6Cxx`: wrong Le, so the command is sent once more with Le `xx`.
///
/// Runs on the I/O queue.
enum ApduExchange {
  private static let sw1MoreData: UInt8 = 0x61
  private static let sw1WrongLength: UInt8 = 0x6C
  private static let insGetResponse: UInt8 = 0xC0
  private static let maxGetResponseRounds = 64

  static func send(
    _ frame: ApduFrame,
    requireConnected: () throws -> Void,
    _ transceive: (ApduFrame) throws -> ApduReply
  ) throws -> ApduResponse {
    var data = Data()
    let continuationCla = Self.getResponseCla(frame.cla)
    var request = frame
    var response = try transceive(request)
    var correctedLe = false
    var rounds = 0
    while true {
      if response.sw1 == sw1WrongLength && !correctedLe {
        correctedLe = true
        request = request.withLe(lengthOf(response.sw2))
        try requireConnected()
        response = try transceive(request)
        continue
      }
      data.append(response.data)
      if response.sw1 == sw1MoreData, let continuationCla, rounds < maxGetResponseRounds {
        rounds += 1
        correctedLe = false
        request = ApduFrame(cla: continuationCla, ins: insGetResponse, p1: 0, p2: 0, data: nil, le: lengthOf(response.sw2))
        try requireConnected()
        response = try transceive(request)
        continue
      }
      let statusWord = (UInt16(response.sw1) << 8) | UInt16(response.sw2)
      return ApduResponse(data: ArrayBuffer.copying(data), statusWord: Double(statusWord))
    }
  }

  /// The CLA of a GET RESPONSE on the same logical channel as `cla`, without its chaining and secure
  /// messaging bits, or `nil` when ISO 7816-4 defines no channel encoding for `cla`. The proprietary
  /// classes (bit 8 set) follow the same layout, as in GlobalPlatform.
  private static func getResponseCla(_ cla: UInt8) -> UInt8? {
    if cla == 0xFF { return nil }
    // x1xx xxxx: channels 4–19, numbered from 4 in the low four bits.
    if cla & 0x40 != 0 { return 0x40 | (cla & 0x0F) }
    // x00x xxxx: channels 0–3 in the low two bits.
    if cla & 0x20 == 0 { return cla & 0x03 }
    // x01x xxxx: reserved for future use.
    return nil
  }

  /// SW2 `00` means 256 bytes.
  private static func lengthOf(_ sw2: UInt8) -> Int {
    return sw2 == 0 ? ApduFrame.maxShortLe : Int(sw2)
  }
}
