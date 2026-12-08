internal import CoreNFC
internal import Foundation

extension NfcReaderSessionOptions {
  /// Maps `technologies` to CoreNFC polling: NfcA and NfcB to ISO 14443, NfcV to ISO 15693 and NfcF to
  /// ISO 18092. iOS refuses ISO 18092 polling without FeliCa system codes in the Info.plist, so NfcF is
  /// skipped then. NfcBarcode has no iOS equivalent.
  func toPollingOption() throws -> NFCTagReaderSession.PollingOption {
    var polling: NFCTagReaderSession.PollingOption = []
    var skippedFeliCa = false
    for technology in technologies {
      switch technology {
      case .nfca, .nfcb:
        polling.insert(.iso14443)
      case .nfcv:
        polling.insert(.iso15693)
      case .nfcf:
        if Self.hasFeliCaSystemCodes {
          polling.insert(.iso18092)
        } else {
          skippedFeliCa = true
        }
      case .nfcbarcode:
        break
      }
    }
    if polling.isEmpty {
      throw NfcError(
        .invalidArgument,
        skippedFeliCa
          ? "Polling for NfcF needs FeliCa system codes under \(Self.feliCaSystemCodesKey) in the app's Info.plist."
          : "technologies must name a technology iOS can poll: NfcA, NfcB, NfcF or NfcV."
      )
    }
    return polling
  }

  private static let feliCaSystemCodesKey = "com.apple.developer.nfc.readersession.felica.systemcodes"

  private static var hasFeliCaSystemCodes: Bool {
    let codes = Bundle.main.object(forInfoDictionaryKey: feliCaSystemCodesKey) as? [String]
    return codes?.isEmpty == false
  }
}
