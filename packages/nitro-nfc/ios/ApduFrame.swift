internal import CoreNFC
internal import Foundation

/// A validated ISO 7816-4 command APDU. CoreNFC encodes it, picking the short form, or the extended
/// form when the data exceeds 255 bytes or Le exceeds 256.
struct ApduFrame {
  static let maxShortLe = 256
  static let maxExtendedData = 65535
  static let maxExtendedLe = 65536

  let cla: UInt8
  let ins: UInt8
  let p1: UInt8
  let p2: UInt8
  let data: Data?
  /// The expected response length, 1–65536, or `nil` for no Le field.
  let le: Int?

  init(cla: UInt8, ins: UInt8, p1: UInt8, p2: UInt8, data: Data?, le: Int?) {
    self.cla = cla
    self.ins = ins
    self.p1 = p1
    self.p2 = p2
    self.data = data
    self.le = le
  }

  /// Validates a JavaScript APDU command and copies its data. Call on the JavaScript thread, which
  /// owns the buffer. Throws an `invalid-argument` `NfcError` for out-of-range fields.
  init(_ command: ApduCommand) throws {
    let data = command.data?.copiedData()
    if let data, data.count > Self.maxExtendedData {
      throw NfcError(.invalidArgument, "APDU data must be at most \(Self.maxExtendedData) bytes.")
    }
    self.init(
      cla: try NumberArguments.toByte(command.cla, "CLA"),
      ins: try NumberArguments.toByte(command.ins, "INS"),
      p1: try NumberArguments.toByte(command.p1, "P1"),
      p2: try NumberArguments.toByte(command.p2, "P2"),
      data: data,
      le: try command.le.map { try NumberArguments.toInt($0, "Le", 1, Self.maxExtendedLe) }
    )
  }

  func withLe(_ le: Int) -> ApduFrame {
    return ApduFrame(cla: cla, ins: ins, p1: p1, p2: p2, data: data, le: le)
  }

  func toPlatform() -> NFCISO7816APDU {
    return NFCISO7816APDU(
      instructionClass: cla,
      instructionCode: ins,
      p1Parameter: p1,
      p2Parameter: p2,
      data: data ?? Data(),
      expectedResponseLength: le ?? -1
    )
  }
}
