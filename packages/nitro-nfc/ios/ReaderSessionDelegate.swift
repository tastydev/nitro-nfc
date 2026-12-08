internal import CoreNFC
internal import Foundation

/// Receives the callbacks of both kinds of CoreNFC session on the session queue and forwards them to
/// its `HybridNfcReaderSession`.
///
/// CoreNFC holds its delegate weakly. The `HybridNfcReaderSession` keeps this object alive and is
/// referenced weakly here, so a session that JavaScript no longer holds is released and invalidates
/// its CoreNFC session.
final class ReaderSessionDelegate: NSObject, NFCTagReaderSessionDelegate, NFCNDEFReaderSessionDelegate {
  weak var owner: HybridNfcReaderSession?

  // MARK: NFCTagReaderSessionDelegate

  func tagReaderSessionDidBecomeActive(_ session: NFCTagReaderSession) {
    owner?.platformSessionDidBecomeActive()
  }

  func tagReaderSession(_ session: NFCTagReaderSession, didInvalidateWithError error: any Error) {
    owner?.platformSessionDidInvalidate(error)
  }

  func tagReaderSession(_ session: NFCTagReaderSession, didDetect tags: [NFCTag]) {
    owner?.platformSessionDidDetect(tags.compactMap { PlatformTag($0) })
  }

  // MARK: NFCNDEFReaderSessionDelegate

  func readerSessionDidBecomeActive(_ session: NFCNDEFReaderSession) {
    owner?.platformSessionDidBecomeActive()
  }

  func readerSession(_ session: NFCNDEFReaderSession, didInvalidateWithError error: any Error) {
    owner?.platformSessionDidInvalidate(error)
  }

  /// Makes the NDEF session a read-write session, which delivers tags instead of messages.
  func readerSession(_ session: NFCNDEFReaderSession, didDetect tags: [any NFCNDEFTag]) {
    owner?.platformSessionDidDetect(tags.map { .ndef($0) })
  }

  /// Required by the protocol, but CoreNFC does not call it once `readerSession(_:didDetect:)` exists.
  func readerSession(_ session: NFCNDEFReaderSession, didDetectNDEFs messages: [NFCNDEFMessage]) {}
}
