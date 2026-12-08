internal import Foundation

extension MifareUltralightVersion {
  /// Decodes the 8-byte GET_VERSION response of NTAG and Ultralight EV1 tags.
  init(response: Data) throws {
    let bytes = [UInt8](response)
    guard bytes.count >= 8 else {
      throw NfcError(.ioFailure, "GET_VERSION returned \(bytes.count) bytes instead of 8.")
    }
    self.init(
      vendorId: Double(bytes[1]),
      productType: Double(bytes[2]),
      productSubtype: Double(bytes[3]),
      majorVersion: Double(bytes[4]),
      minorVersion: Double(bytes[5]),
      storageSize: Double(bytes[6]),
      protocolType: Double(bytes[7])
    )
  }
}
