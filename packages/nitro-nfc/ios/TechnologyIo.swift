internal import Foundation
internal import NitroModules

/// The shared I/O of one technology handle: connection state, the stored transceive timeout, and
/// running work on the I/O queue with errors mapped to `NfcError` and timing reported to
/// `IoTimingRecorder`.
///
/// JavaScript-owned `ArrayBuffer`s are copied on the calling thread before work moves to the I/O
/// queue. This object is the identity `TagConnection` tracks for its handle.
final class TechnologyIo {
  let technology: NfcTechnology
  let connection: TagConnection
  private let lock = NSLock()
  private var configuredTimeoutMs: Double?

  init(_ technology: NfcTechnology, _ connection: TagConnection) {
    self.technology = technology
    self.connection = connection
  }

  var isConnected: Bool {
    return connection.isConnected(self)
  }

  /// The timeout set with `setTimeout`, or 0. CoreNFC has no transceive timeout to apply it to.
  var timeoutMs: Double {
    return lock.withLock { configuredTimeoutMs ?? 0 }
  }

  func connect() -> any Promise<Void> {
    let promise: any Promise<Void> = .pending()
    return submit("connect", promise) { try self.connection.connect(self) }
  }

  func close() -> any Promise<Void> {
    let promise: any Promise<Void> = .pending()
    return submit("close", promise) { self.connection.close(self) }
  }

  /// Validates and keeps the timeout, so `timeout` reads it back as on Android. It has no effect on iOS.
  func setTimeout(_ timeoutMs: Double) -> any Promise<Void> {
    let promise: any Promise<Void> = .pending()
    return submit("setTimeout", promise) {
      let value = try NumberArguments.toInt(timeoutMs, "The timeout", 1, Int(Int32.max))
      self.lock.withLock { self.configuredTimeoutMs = Double(value) }
    }
  }

  /// Runs `block` on the I/O queue once the handle is connected, and settles `promise` with its result.
  @discardableResult
  func run<R>(_ operation: String, _ promise: any Promise<R>, timingId: String? = nil, _ block: @escaping () throws -> R) -> any Promise<R> {
    return submit(operation, promise, timingId: timingId) {
      try self.connection.requireConnected(self)
      return try block()
    }
  }

  func transceive(_ data: ArrayBuffer, timingId: String?, _ exchange: @escaping (Data) throws -> Data) -> any Promise<ArrayBuffer> {
    let frame = data.copiedData()
    let promise: any Promise<ArrayBuffer> = .pending()
    return run("transceive", promise, timingId: timingId) {
      return ArrayBuffer.copying(try IoTimingRecorder.frame { try exchange(frame) })
    }
  }

  func transceiveMany(_ commands: [ArrayBuffer], timingId: String?, _ exchange: @escaping (Data) throws -> Data) -> any Promise<[ArrayBuffer]> {
    let batch: FrameBatch
    do {
      batch = try FrameBatch(commands)
    } catch {
      return .rejected(with: error)
    }
    let promise: any Promise<[ArrayBuffer]> = .pending()
    return run("transceiveMany", promise, timingId: timingId) {
      try batch.exchange(requireConnected: { try self.connection.requireConnected(self) }) { frame in
        try IoTimingRecorder.frame { try exchange(frame) }
      }
    }
  }

  private func submit<R>(_ operation: String, _ promise: any Promise<R>, timingId: String? = nil, _ block: @escaping () throws -> R) -> any Promise<R> {
    let call = IoTimingRecorder.startCall(timingId)
    NfcIoQueue.io.async {
      do {
        let result = try IoTimingRecorder.measure(self.technology, operation, call) { () throws -> R in
          do {
            return try block()
          } catch {
            throw self.mapError(error, operation)
          }
        }
        promise.resolve(result: result)
      } catch {
        promise.reject(error: error)
      }
    }
    return promise
  }

  private func mapError(_ error: any Error, _ operation: String) -> NfcError {
    let mapped = NfcError.fromPlatformError(error, operation: operation)
    // Only CoreNFC reporting the tag lost or disconnected ends the connection. nitro-nfc's own checks,
    // such as I/O on a handle that was never connected, leave the tag's other handle working.
    if !(error is NfcError), mapped.code == .tagLost || mapped.code == .notConnected {
      connection.forgetPlatformConnection()
    }
    return mapped
  }
}
