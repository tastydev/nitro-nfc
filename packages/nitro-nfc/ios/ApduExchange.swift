internal import Foundation
internal import NitroModules

/// Sends one APDU and follows the ISO 7816-4 status words that ask for another exchange, without
/// returning to JavaScript in between:
/// - `61xx`: more data is available, fetched with GET RESPONSE.
/// - `6Cxx`: wrong Le, so the command is sent once more with Le `xx`.
///
/// Runs on the I/O queue.
enum ApduExchange {
  private static let sw1MoreData: UInt8 = 0x61
  private static let sw1WrongLength: UInt8 = 0x6C
  private static let insGetResponse: UInt8 = 0xC0
  private static let maxGetResponseRounds = 64

  static func send(_ frame: ApduFrame, _ transceive: (ApduFrame) throws -> ApduReply) throws -> ApduResponse {
    var data = Data()
    var request = frame
    var response = try transceive(request)
    var correctedLe = false
    var rounds = 0
    while true {
      if response.sw1 == sw1WrongLength && !correctedLe {
        correctedLe = true
        request = request.withLe(lengthOf(response.sw2))
        response = try transceive(request)
        continue
      }
      data.append(response.data)
      if response.sw1 == sw1MoreData && rounds < maxGetResponseRounds {
        rounds += 1
        // GET RESPONSE keeps the command's logical channel (the low CLA bits).
        let getResponse = ApduFrame(cla: frame.cla & 0x03, ins: insGetResponse, p1: 0, p2: 0, data: nil, le: lengthOf(response.sw2))
        response = try transceive(getResponse)
        continue
      }
      let statusWord = (UInt16(response.sw1) << 8) | UInt16(response.sw2)
      return ApduResponse(data: ArrayBuffer.copying(data), statusWord: Double(statusWord))
    }
  }

  /// SW2 `00` means 256 bytes.
  private static func lengthOf(_ sw2: UInt8) -> Int {
    return sw2 == 0 ? ApduFrame.maxShortLe : Int(sw2)
  }
}
