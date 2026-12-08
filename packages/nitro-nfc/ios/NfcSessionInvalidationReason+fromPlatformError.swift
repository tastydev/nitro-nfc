internal import CoreNFC
internal import Foundation

extension NfcSessionInvalidationReason {
  /// Maps the error a CoreNFC session was invalidated with.
  init(platformError error: any Error) {
    let nsError = error as NSError
    guard nsError.domain == NFCErrorDomain else {
      self = .systemerror
      return
    }
    switch nsError.code {
    case NFCReaderError.Code.readerSessionInvalidationErrorUserCanceled.rawValue:
      self = .usercanceled
    case NFCReaderError.Code.readerSessionInvalidationErrorSessionTimeout.rawValue:
      self = .timeout
    default:
      self = .systemerror
    }
  }
}
