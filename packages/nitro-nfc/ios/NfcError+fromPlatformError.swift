internal import CoreNFC
internal import Foundation

extension NfcError {
  /// Maps a CoreNFC failure during `operation` to an `NfcError`. Already-mapped `NfcError`s pass
  /// through unchanged.
  static func fromPlatformError(_ error: any Error, operation: String) -> NfcError {
    if let error = error as? NfcError { return error }
    let nsError = error as NSError
    let detail = nsError.localizedDescription
    guard nsError.domain == NFCErrorDomain else {
      return NfcError(.ioFailure, "\(operation) failed: \(detail).")
    }
    switch nsError.code {
    case NFCReaderError.Code.readerErrorUnsupportedFeature.rawValue:
      // CoreNFC also reports a missing entitlement this way.
      return NfcError(
        .notSupported,
        "iOS refused \(operation): \(detail). The device has no NFC reader, or the app lacks the NFC Tag Reading "
          + "entitlement (com.apple.developer.nfc.readersession.formats with TAG).")
    case NFCReaderError.Code.readerErrorSecurityViolation.rawValue:
      return NfcError(
        .notSupported,
        "iOS refused \(operation): \(detail). Check the NFC entitlement (TAG), NFCReaderUsageDescription, and the "
          + "ISO 7816 application identifiers in the app's Info.plist.")
    case NFCReaderError.Code.readerErrorInvalidParameter.rawValue,
      NFCReaderError.Code.readerErrorInvalidParameterLength.rawValue,
      NFCReaderError.Code.readerErrorParameterOutOfBound.rawValue,
      NFCReaderError.Code.readerTransceiveErrorPacketTooLong.rawValue,
      NFCReaderError.Code.tagCommandConfigurationErrorInvalidParameters.rawValue:
      return NfcError(.invalidArgument, "\(operation) rejected its arguments: \(detail).")
    case NFCReaderError.Code.readerErrorRadioDisabled.rawValue:
      return NfcError(.notEnabled, "NFC is turned off: \(detail).")
    // NFCReaderErrorIneligible and NFCReaderErrorAccessNotAccepted, iOS 26 and newer.
    case 7, 8:
      return NfcError(.notSupported, "iOS refused \(operation): \(detail).")
    case NFCReaderError.Code.readerTransceiveErrorTagConnectionLost.rawValue:
      return NfcError(.tagLost, "The tag left the field during \(operation).")
    case NFCReaderError.Code.readerTransceiveErrorTagResponseError.rawValue:
      if let code = nsError.userInfo[NFCISO15693TagResponseErrorKey] as? NSNumber {
        return NfcError(.ioFailure, "\(operation) failed with ISO 15693 error \(String(format: "0x%02X", code.intValue)).")
      }
      return NfcError(.ioFailure, "\(operation) failed: \(detail).")
    case NFCReaderError.Code.readerTransceiveErrorSessionInvalidated.rawValue,
      NFCReaderError.Code.readerSessionInvalidationErrorUserCanceled.rawValue,
      NFCReaderError.Code.readerSessionInvalidationErrorSessionTimeout.rawValue,
      NFCReaderError.Code.readerSessionInvalidationErrorSessionTerminatedUnexpectedly.rawValue,
      NFCReaderError.Code.readerSessionInvalidationErrorSystemIsBusy.rawValue,
      NFCReaderError.Code.readerSessionInvalidationErrorFirstNDEFTagRead.rawValue:
      return NfcError(.sessionInvalidated, "The reader session ended during \(operation): \(detail).")
    case NFCReaderError.Code.readerTransceiveErrorTagNotConnected.rawValue:
      return NfcError(.notConnected, "\(operation) needs a connected tag. Call connect() on this handle first.")
    case NFCReaderError.Code.ndefReaderSessionErrorTagNotWritable.rawValue:
      return NfcError(.notWritable, "This tag is read-only.")
    case NFCReaderError.Code.ndefReaderSessionErrorTagSizeTooSmall.rawValue:
      return NfcError(.messageTooLarge, "The message does not fit on the tag.")
    case NFCReaderError.Code.ndefReaderSessionErrorZeroLengthMessage.rawValue:
      return NfcError(.invalidArgument, "\(operation) needs a non-empty NDEF message.")
    default:
      return NfcError(.ioFailure, "\(operation) failed: \(detail).")
    }
  }

  /// Whether `error` means the tag or its session is gone, so reconnecting or falling back cannot help.
  static func isTagGone(_ error: any Error) -> Bool {
    let code = fromPlatformError(error, operation: "").code
    return code == .tagLost || code == .sessionInvalidated
  }

  /// Whether `error` is CoreNFC reporting that a tag holds no NDEF message.
  static func isZeroLengthMessage(_ error: any Error) -> Bool {
    let nsError = error as NSError
    return nsError.domain == NFCErrorDomain
      && nsError.code == NFCReaderError.Code.ndefReaderSessionErrorZeroLengthMessage.rawValue
  }
}
