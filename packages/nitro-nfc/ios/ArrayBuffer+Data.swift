internal import Foundation
internal import NitroModules
internal import NitroModulesCxx

extension ArrayBuffer {
  /// Copies `data` into a new native-owned buffer that any thread can hand to JavaScript.
  static func copying(_ data: Data) -> ArrayBuffer {
    // `copy(data:)` throws only for a non-empty `Data` without a base address, which cannot happen.
    return (try? ArrayBuffer.copy(data: data)) ?? ArrayBuffer.empty()
  }

  /// Copies the bytes out of a JavaScript-owned buffer. Call on the JavaScript thread, which owns the
  /// buffer, before work moves to the I/O queue.
  func copiedData() -> Data {
    return toData(copyIfNeeded: true)
  }
}
