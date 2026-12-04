internal import NitroModules

/// A discovered tag on iOS. Not created until the CoreNFC session lands.
///
/// iOS phase TODO: wrap `NFCTag` and its session. Handle getters map the tag's case:
/// `.iso7816` -> `HybridIsoDep`, `.miFare` -> `HybridNfcA` (plus `HybridMifareUltralight` for the
/// Ultralight family), `.iso15693` -> `HybridNfcV`, `.feliCa` -> `HybridNfcF`; every case conforming to
/// `NFCNDEFTag` -> `HybridNdef`. `NdefFormatable`, `NfcB`, `MifareClassic` and `NfcBarcode` stay `nil`.
final class HybridNfcTag: HybridNfcTagSpec {
  var id: ArrayBuffer {
    return ArrayBuffer.empty()
  }

  var technologies: [NfcTechnology] {
    return []
  }

  func getNdef() throws -> (any HybridNdefSpec)? { return nil }
  func getNdefFormatable() throws -> (any HybridNdefFormatableSpec)? { return nil }
  func getIsoDep() throws -> (any HybridIsoDepSpec)? { return nil }
  func getNfcA() throws -> (any HybridNfcASpec)? { return nil }
  func getNfcB() throws -> (any HybridNfcBSpec)? { return nil }
  func getNfcF() throws -> (any HybridNfcFSpec)? { return nil }
  func getNfcV() throws -> (any HybridNfcVSpec)? { return nil }
  func getMifareClassic() throws -> (any HybridMifareClassicSpec)? { return nil }
  func getMifareUltralight() throws -> (any HybridMifareUltralightSpec)? { return nil }
  func getNfcBarcode() throws -> (any HybridNfcBarcodeSpec)? { return nil }

  /// iOS has no equivalent of Android's `NfcAdapter.ignore`.
  func ignoreUntilRemoved(debounceMs: Double, onRemoved: any Callback<(), Void>) throws -> Bool {
    return false
  }
}
