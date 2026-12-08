internal import NitroModules
internal import NitroModulesCxx

/// Android only: `NfcTag.getNfcBarcode()` always returns `nil` on iOS, so this is never created.
final class HybridNfcBarcode: HybridNfcBarcodeSpec {
  var technology: NfcTechnology { return .nfcbarcode }
  var isConnected: Bool { return false }
  var type: NfcBarcodeType { return .unknown }
  var barcode: ArrayBuffer { return ArrayBuffer.empty() }

  func connect() throws -> any Promise<Void> { throw NfcError.androidOnly("NfcBarcode.connect") }
  func close() throws -> any Promise<Void> { throw NfcError.androidOnly("NfcBarcode.close") }
}
