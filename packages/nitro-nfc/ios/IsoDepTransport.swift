internal import CoreNFC
internal import Foundation

/// How ISO-DEP command APDUs reach a tag: an ISO 7816 tag, or a MIFARE DESFire or Plus tag through
/// `sendMiFareISO7816Command`.
enum IsoDepTransport {
  case iso7816(any NFCISO7816Tag)
  case miFare(any NFCMiFareTag)

  /// Sends one APDU and blocks until the response. Call only on the I/O queue.
  func send(_ apdu: NFCISO7816APDU) throws -> ApduReply {
    do {
      switch self {
      case .iso7816(let tag):
        return try tag.sendCommandBlocking(apdu)
      case .miFare(let tag):
        return try tag.sendMiFareISO7816CommandBlocking(apdu)
      }
    } catch {
      throw Self.refusedSelect(error, apdu) ?? error
    }
  }

  private static let selectIdentifiersKey = "com.apple.developer.nfc.readersession.iso7816.select-identifiers"

  /// iOS refuses a SELECT by DF name (INS A4, P1 04) with `NFCReaderErrorSecurityViolation`, whose
  /// message is "Missing required entitlement", when the Info.plist does not list the application
  /// identifier. It also refuses payment applications, such as the PPSE `2PAY.SYS.DDF01`, even when
  /// listed: those need Apple's separate `NFCPaymentTagReaderSession`. Names the refused identifier
  /// and the reason instead.
  private static func refusedSelect(_ error: any Error, _ apdu: NFCISO7816APDU) -> NfcError? {
    let nsError = error as NSError
    guard nsError.domain == NFCErrorDomain,
      nsError.code == NFCReaderError.Code.readerErrorSecurityViolation.rawValue,
      apdu.instructionCode == 0xA4,
      apdu.p1Parameter == 0x04
    else { return nil }
    let aid = (apdu.data ?? Data()).map { String(format: "%02X", $0) }.joined()
    let listed = Bundle.main.object(forInfoDictionaryKey: selectIdentifiersKey) as? [String] ?? []
    if !aid.isEmpty, listed.contains(where: { $0.uppercased() == aid }) {
      return NfcError(
        .notSupported,
        "iOS refused SELECT of application \(aid) although the Info.plist lists it. iOS reserves payment applications, "
          + "such as the PPSE 2PAY.SYS.DDF01, for Apple's NFCPaymentTagReaderSession."
      )
    }
    return NfcError(
      .notSupported,
      "iOS refused SELECT of application \(aid.isEmpty ? "(empty)" : aid). iOS selects by name only the application "
        + "identifiers listed under \(selectIdentifiersKey) in the app's Info.plist, byte for byte."
    )
  }

  /// Whether extended-length APDUs reach the card. `NFCISO7816APDU` encodes them for ISO 7816 tags;
  /// DESFire and Plus cards reached through their MIFARE interface generally take only short APDUs.
  var supportsExtendedLength: Bool {
    switch self {
    case .iso7816:
      return true
    case .miFare:
      return false
    }
  }

  var historicalBytes: Data? {
    switch self {
    case .iso7816(let tag):
      return tag.historicalBytes
    case .miFare(let tag):
      return tag.historicalBytes
    }
  }

  /// The ATQB application data of a type B card. DESFire and Plus are type A.
  var applicationData: Data? {
    switch self {
    case .iso7816(let tag):
      return tag.applicationData
    case .miFare:
      return nil
    }
  }

  var initialSelectedAid: String? {
    switch self {
    case .iso7816(let tag):
      return tag.initialSelectedAID.isEmpty ? nil : tag.initialSelectedAID
    case .miFare:
      return nil
    }
  }
}
