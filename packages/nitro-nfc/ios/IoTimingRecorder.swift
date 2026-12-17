internal import Dispatch
internal import NitroModules

/// Measures radio operations for `Nfc.addOnIoTimingListener`. Nothing is measured while there is no
/// listener.
///
/// `measure` wraps one handle operation on the I/O queue; `frame` wraps each radio exchange inside
/// it. The frame list is plain state because the serial I/O queue runs one operation at a time.
enum IoTimingRecorder {
  private static let listeners = ListenerSet<any Callback<(NfcIoTiming), Void>>()
  private static var frames: [Double]?

  static var isRecording: Bool {
    return !listeners.isEmpty
  }

  static func addListener(_ listener: any Callback<(NfcIoTiming), Void>) -> ListenerSubscription {
    return listeners.add(listener)
  }

  /// When an operation was called.
  struct Call {
    let calledAt: UInt64
    let timingId: String?
  }

  /// The `Call` to pass to `measure`, taken on the calling (JavaScript) thread, or `nil` when not
  /// recording.
  static func startCall(_ timingId: String? = nil) -> Call? {
    return isRecording ? Call(calledAt: now(), timingId: timingId) : nil
  }

  /// Runs `block` on the I/O queue and reports its timing when a listener exists.
  static func measure<R>(
    _ technology: NfcTechnology,
    _ operation: String,
    _ call: Call?,
    _ block: () throws -> R
  ) rethrows -> R {
    guard let call, isRecording else { return try block() }
    let startedAt = now()
    frames = []
    var succeeded = false
    defer {
      let recordedFrames = frames ?? []
      frames = nil
      let timing = NfcIoTiming(
        technology: technology,
        operation: operation,
        queuedMs: milliseconds(from: call.calledAt, to: startedAt),
        durationMs: milliseconds(from: startedAt, to: now()),
        frameDurationsMs: recordedFrames,
        succeeded: succeeded,
        timingId: call.timingId
      )
      for listener in listeners.snapshot {
        listener.callAndForget(timing)
      }
    }
    let result = try block()
    succeeded = true
    return result
  }

  /// Runs one radio exchange and records its duration in the current `measure`, if any.
  static func frame<R>(_ exchange: () throws -> R) rethrows -> R {
    guard frames != nil else { return try exchange() }
    let startedAt = now()
    defer { frames?.append(milliseconds(from: startedAt, to: now())) }
    return try exchange()
  }

  private static func now() -> UInt64 {
    return DispatchTime.now().uptimeNanoseconds
  }

  private static func milliseconds(from start: UInt64, to end: UInt64) -> Double {
    return Double(end &- start) / 1_000_000
  }
}
