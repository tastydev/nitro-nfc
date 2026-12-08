internal import Dispatch
internal import Foundation

/// The queues of `nitro-nfc` on iOS.
///
/// - `io` performs all radio I/O, like the Android `NfcIoExecutor`. The controller talks to one tag
///   at a time, so one serial queue runs commands in call order and keeps them off the JavaScript
///   (main) thread. Its work blocks on CoreNFC completion handlers with `blocking`, which keeps the
///   protocol loops (APDU chaining, FAST_READ, ISO 15693 blocks) synchronous ports of the Kotlin code.
/// - `session` is the CoreNFC session queue. It receives the delegate callbacks and every completion
///   handler, and never blocks, so `io` can wait on it without deadlocking.
enum NfcIoQueue {
  static let io = DispatchQueue(label: "nitro-nfc-io", qos: .userInitiated)
  static let session = DispatchQueue(label: "nitro-nfc-session", qos: .userInitiated)

  /// CoreNFC answers every call, with an error once the tag or session is gone. This only keeps a
  /// call that never completes from blocking the I/O queue forever; 60 seconds is the session limit.
  private static let completionTimeout: DispatchTimeInterval = .seconds(60)

  /// Starts a CoreNFC call and blocks until it calls `complete`. Call only on `io`.
  static func blocking<T>(
    _ operation: String,
    _ start: (_ complete: @escaping @Sendable (Result<T, any Error>) -> Void) -> Void
  ) throws -> T {
    dispatchPrecondition(condition: .onQueue(io))
    let semaphore = DispatchSemaphore(value: 0)
    let box = ResultBox<T>()
    start { result in
      box.result = result
      semaphore.signal()
    }
    if semaphore.wait(timeout: .now() + completionTimeout) == .timedOut {
      throw NfcError(.ioFailure, "CoreNFC did not complete \(operation) within 60 seconds.")
    }
    guard let result = box.result else {
      throw NfcError(.ioFailure, "CoreNFC completed \(operation) without a result.")
    }
    return try result.get()
  }

  /// Carries a completion result from the session queue to the waiting I/O queue. The semaphore
  /// orders the write before the read.
  private final class ResultBox<T>: @unchecked Sendable {
    var result: Result<T, any Error>?
  }
}
