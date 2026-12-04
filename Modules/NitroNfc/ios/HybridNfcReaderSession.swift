internal import NitroModules

/// A reader session on iOS.
///
/// iOS phase TODO: wrap `NFCTagReaderSession` with polling options from `options.technologies`
/// (A/B -> `.iso14443`, V -> `.iso15693`, F -> `.iso18092`), a dedicated serial `DispatchQueue` as the
/// delegate queue, and `alertMessage`. `tagReaderSession(_:didDetect:)` wraps each `NFCTag` in a
/// `HybridNfcTag`; `didInvalidateWithError` maps `NFCReaderError` codes to
/// `NfcSessionInvalidationReason` and calls the invalidated listeners. `restartPolling()` and
/// `stop(errorMessage:)` map to `restartPolling()` and `invalidate(errorMessage:)`.
final class HybridNfcReaderSession: HybridNfcReaderSessionSpec {
  private let options: NfcReaderSessionOptions
  private var alertMessage: String?

  init(options: NfcReaderSessionOptions) throws {
    self.options = options
    self.alertMessage = options.alertMessage
    try super.init()
  }

  var isActive: Bool {
    return false
  }

  func start() throws -> any Promise<Void> {
    throw NfcNotImplemented.error("NfcReaderSession.start")
  }

  func stop(errorMessage: String?) throws {}

  func restartPolling() throws {}

  func setAlertMessage(message: String) throws {
    alertMessage = message
  }

  func addOnTagDiscoveredListener(listener: any Callback<((any HybridNfcTagSpec)), Void>) throws -> ListenerSubscription {
    return ListenerSubscription(remove: .native {})
  }

  func addOnInvalidatedListener(listener: any Callback<(NfcSessionInvalidationReason, String), Void>) throws -> ListenerSubscription {
    return ListenerSubscription(remove: .native {})
  }
}
