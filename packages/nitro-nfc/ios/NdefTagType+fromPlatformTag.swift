internal import CoreNFC

extension NdefTagType {
  /// The NFC Forum tag type a CoreNFC tag stores NDEF data in. Tags of an NDEF-only session do not
  /// reveal their type.
  init(platformTag: PlatformTag) {
    switch platformTag {
    case .feliCa:
      self = .nfcforumtype3
    case .iso7816:
      self = .nfcforumtype4
    case .iso15693:
      self = .nfcforumtype5
    case .miFare(let tag):
      switch tag.mifareFamily {
      case .ultralight:
        self = .nfcforumtype2
      case .desfire:
        self = .nfcforumtype4
      default:
        self = .unknown
      }
    case .ndef:
      self = .unknown
    }
  }
}
