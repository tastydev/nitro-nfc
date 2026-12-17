internal import Foundation
internal import NitroModules

/// Validate before copying on the JS thread. Check session ownership again between radio exchanges.
struct FrameBatch {
  private let frames: [Data]

  init(_ commands: [ArrayBuffer]) throws {
    guard commands.count <= 256, commands.reduce(0, { $0 + $1.size }) <= 1_048_576 else {
      throw NfcError(.invalidArgument, "A batch accepts up to 256 frames and 1 MiB.")
    }
    frames = commands.map { $0.copiedData() }
  }

  func exchange(requireConnected: () throws -> Void, send: (Data) throws -> Data) throws -> [ArrayBuffer] {
    return try frames.map { frame in
      try requireConnected()
      let response = try send(frame)
      return ArrayBuffer.copying(response)
    }
  }
}
