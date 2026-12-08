internal import CoreNFC
internal import Foundation

/// A tag from either kind of CoreNFC reader session: one case per `NFCTag` type of an
/// `NFCTagReaderSession`, plus the bare `NFCNDEFTag` of an `NFCNDEFReaderSession`.
enum PlatformTag {
  case feliCa(any NFCFeliCaTag)
  case iso7816(any NFCISO7816Tag)
  case iso15693(any NFCISO15693Tag)
  case miFare(any NFCMiFareTag)
  case ndef(any NFCNDEFTag)

  /// Wraps a tag from an `NFCTagReaderSession`, or returns `nil` for a type this module does not know.
  init?(_ tag: NFCTag) {
    switch tag {
    case .feliCa(let tag):
      self = .feliCa(tag)
    case .iso7816(let tag):
      self = .iso7816(tag)
    case .iso15693(let tag):
      self = .iso15693(tag)
    case .miFare(let tag):
      self = .miFare(tag)
    @unknown default:
      return nil
    }
  }

  /// The tag as `NFCTagReaderSession.connect(to:)` takes it; `nil` for a tag of an NDEF session.
  var nfcTag: NFCTag? {
    switch self {
    case .feliCa(let tag):
      return .feliCa(tag)
    case .iso7816(let tag):
      return .iso7816(tag)
    case .iso15693(let tag):
      return .iso15693(tag)
    case .miFare(let tag):
      return .miFare(tag)
    case .ndef:
      return nil
    }
  }

  /// Every CoreNFC tag type is also an `NFCNDEFTag`.
  var ndefTag: any NFCNDEFTag {
    switch self {
    case .feliCa(let tag):
      return tag
    case .iso7816(let tag):
      return tag
    case .iso15693(let tag):
      return tag
    case .miFare(let tag):
      return tag
    case .ndef(let tag):
      return tag
    }
  }

  /// The CoreNFC object, for telling tags apart.
  var object: AnyObject {
    return ndefTag
  }

  /// The tag identifier in the byte order Android reports. ISO 15693 UIDs go over the air least
  /// significant byte first, which is Android's order, while CoreNFC reports them big-endian.
  /// CoreNFC does not reveal the identifier of a tag from an NDEF session.
  var identifier: Data {
    switch self {
    case .feliCa(let tag):
      return tag.currentIDm
    case .iso7816(let tag):
      return tag.identifier
    case .iso15693(let tag):
      return Data(tag.identifier.reversed())
    case .miFare(let tag):
      return tag.identifier
    case .ndef:
      return Data()
    }
  }

  /// How ISO-DEP commands reach the tag: an ISO 7816 tag, or a MIFARE DESFire or Plus tag that iOS did
  /// not report as ISO 7816 because none of the app's application identifiers matched.
  var isoDepTransport: IsoDepTransport? {
    switch self {
    case .iso7816(let tag):
      return .iso7816(tag)
    case .miFare(let tag) where tag.mifareFamily == .desfire || tag.mifareFamily == .plus:
      return .miFare(tag)
    default:
      return nil
    }
  }

  /// The technologies of this tag, in the order Android lists them, with `Ndef` when discovery found
  /// NDEF data.
  func technologies(hasNdef: Bool) -> [NfcTechnology] {
    var technologies: [NfcTechnology]
    switch self {
    case .feliCa:
      technologies = [.nfcf]
    case .iso7816:
      technologies = [.isodep]
    case .iso15693:
      technologies = [.nfcv]
    case .miFare(let tag):
      technologies = [.nfca]
      if tag.mifareFamily == .ultralight { technologies.append(.mifareultralight) }
      if isoDepTransport != nil { technologies.insert(.isodep, at: 0) }
    case .ndef:
      technologies = []
    }
    if hasNdef { technologies.append(.ndef) }
    return technologies
  }
}
