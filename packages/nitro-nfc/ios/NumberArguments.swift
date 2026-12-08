internal import Foundation

/// Validates JavaScript numbers and byte arrays passed to the NFC API. Each check throws an
/// `invalid-argument` `NfcError` naming the argument.
enum NumberArguments {
  static func toInt(_ value: Double, _ name: String, _ minimum: Int, _ maximum: Int) throws -> Int {
    guard value.isFinite, value == value.rounded(.down), value >= Double(minimum), value <= Double(maximum) else {
      throw NfcError(.invalidArgument, "\(name) must be an integer from \(minimum) to \(maximum).")
    }
    return Int(value)
  }

  static func toByte(_ value: Double, _ name: String) throws -> UInt8 {
    return UInt8(try toInt(value, name, 0, 0xFF))
  }

  static func requireSize(_ bytes: Data, _ size: Int, _ name: String) throws {
    if bytes.count != size {
      throw NfcError(.invalidArgument, "\(name) must be \(size) bytes, not \(bytes.count).")
    }
  }
}
