internal import CoreNFC
internal import Foundation

/// The CoreNFC session behind an `NfcReaderSession`: an `NFCTagReaderSession`, or an
/// `NFCNDEFReaderSession` for `ndefOnly`.
enum PlatformReaderSession {
  case tag(NFCTagReaderSession)
  case ndef(NFCNDEFReaderSession)

  private var base: NFCReaderSession {
    switch self {
    case .tag(let session):
      return session
    case .ndef(let session):
      return session
    }
  }

  func begin(alertMessage: String?) {
    if let alertMessage { base.alertMessage = alertMessage }
    base.begin()
  }

  func setAlertMessage(_ message: String) {
    base.alertMessage = message
  }

  /// Ends the session. A non-empty `errorMessage` is shown in the sheet as a failure.
  func invalidate(errorMessage: String?) {
    if let errorMessage, !errorMessage.isEmpty {
      base.invalidate(errorMessage: errorMessage)
    } else {
      base.invalidate()
    }
  }

  func restartPolling() {
    switch self {
    case .tag(let session):
      session.restartPolling()
    case .ndef(let session):
      session.restartPolling()
    }
  }

  /// Connects to `tag` and blocks until CoreNFC answers. Call only on the I/O queue.
  func connect(to tag: PlatformTag) throws {
    switch self {
    case .tag(let session):
      guard let nfcTag = tag.nfcTag else {
        throw NfcError(.invalidArgument, "This tag belongs to another kind of reader session.")
      }
      try NfcIoQueue.blocking("connect") { complete in
        session.connect(to: nfcTag) { error in complete(Result(error: error)) }
      }
    case .ndef(let session):
      try NfcIoQueue.blocking("connect") { complete in
        session.connect(to: tag.ndefTag) { error in complete(Result(error: error)) }
      }
    }
  }
}

extension Result where Success == Void, Failure == any Error {
  /// Turns a CoreNFC completion error into a result.
  init(error: (any Error)?) {
    if let error {
      self = .failure(error)
    } else {
      self = .success(())
    }
  }
}
