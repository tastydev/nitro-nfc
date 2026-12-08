internal import CoreNFC
internal import NitroModules

/// A tag discovered by an iOS reader session. Technology handles are created on first access and
/// cached, and they share one `TagConnection`, so connecting one closes the others.
///
/// The handle getters run on the JavaScript thread only.
final class HybridNfcTag: HybridNfcTagSpec {
  private let platform: PlatformTag
  private let connection: TagConnection
  private let ndefDiscovery: NdefDiscovery?

  let id: ArrayBuffer
  let technologies: [NfcTechnology]

  /// - Parameters:
  ///   - ndef: The NDEF state read on discovery, or `nil` when the tag offers no NDEF.
  ///   - generation: The polling generation of `owner` that discovered the tag.
  init(tag: PlatformTag, ndef: NdefDiscovery?, owner: HybridNfcReaderSession, generation: Int) throws {
    self.platform = tag
    self.connection = TagConnection(tag: tag, owner: owner, generation: generation)
    self.ndefDiscovery = ndef
    self.id = ArrayBuffer.copying(tag.identifier)
    self.technologies = tag.technologies(hasNdef: ndef != nil)
    try super.init()
  }

  private lazy var ndef: HybridNdef? = ndefDiscovery.flatMap { discovery in
    try? HybridNdef(tag: platform.ndefTag, type: NdefTagType(platformTag: platform), discovery: discovery, connection: connection)
  }

  private lazy var isoDep: HybridIsoDep? = platform.isoDepTransport.flatMap { transport in
    try? HybridIsoDep(transport: transport, connection: connection)
  }

  private lazy var nfcA: HybridNfcA? = {
    guard case .miFare(let tag) = platform else { return nil }
    return try? HybridNfcA(tag: tag, connection: connection)
  }()

  private lazy var nfcF: HybridNfcF? = {
    guard case .feliCa(let tag) = platform else { return nil }
    return try? HybridNfcF(tag: tag, connection: connection)
  }()

  private lazy var nfcV: HybridNfcV? = {
    guard case .iso15693(let tag) = platform else { return nil }
    return try? HybridNfcV(tag: tag, uid: platform.identifier, connection: connection)
  }()

  private lazy var mifareUltralight: HybridMifareUltralight? = {
    guard case .miFare(let tag) = platform, tag.mifareFamily == .ultralight else { return nil }
    return try? HybridMifareUltralight(tag: tag, connection: connection)
  }()

  func getNdef() throws -> (any HybridNdefSpec)? { return ndef }
  func getIsoDep() throws -> (any HybridIsoDepSpec)? { return isoDep }
  func getNfcA() throws -> (any HybridNfcASpec)? { return nfcA }
  func getNfcF() throws -> (any HybridNfcFSpec)? { return nfcF }
  func getNfcV() throws -> (any HybridNfcVSpec)? { return nfcV }
  func getMifareUltralight() throws -> (any HybridMifareUltralightSpec)? { return mifareUltralight }

  /// Android only.
  func getNdefFormatable() throws -> (any HybridNdefFormatableSpec)? { return nil }
  /// Android only: iOS has no raw ISO 14443-B access.
  func getNfcB() throws -> (any HybridNfcBSpec)? { return nil }
  /// Android only: CoreNFC cannot read MIFARE Classic.
  func getMifareClassic() throws -> (any HybridMifareClassicSpec)? { return nil }
  /// Android only.
  func getNfcBarcode() throws -> (any HybridNfcBarcodeSpec)? { return nil }

  /// iOS has no equivalent of Android's `NfcAdapter.ignore`.
  func ignoreUntilRemoved(debounceMs: Double, onRemoved: any Callback<(), Void>) throws -> Bool {
    return false
  }
}
