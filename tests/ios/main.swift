internal import Foundation

enum NfcTechnology { case ndef, isoDep }
struct ArrayBuffer {
  let bytes: Data
  var size: Int { bytes.count }
  static func copying(_ data: Data) -> Self { Self(bytes: data) }
  func copiedData() -> Data { bytes }
}
struct ApduCommand {
  let cla, ins, p1, p2: Double
  let data: ArrayBuffer?
  let le: Double?
}
struct ApduReply {
  let data: Data
  let sw1, sw2: UInt8
}
struct ApduResponse {
  let data: ArrayBuffer
  let statusWord: Double
}

let command = ApduFrame(cla: 0, ins: 0xA4, p1: 0, p2: 0, data: nil, le: 10)
for initialCorrection in [false, true] {
  var sent = [ApduFrame]()
  var replies = [
    ApduReply(data: Data([1]), sw1: 0x61, sw2: 4),
    ApduReply(data: Data(), sw1: 0x6C, sw2: 2),
    ApduReply(data: Data([2]), sw1: 0x90, sw2: 0),
  ]
  if initialCorrection { replies.insert(ApduReply(data: Data(), sw1: 0x6C, sw2: 8), at: 0) }
  var checks = 0
  let answer = try ApduExchange.send(command, requireConnected: { checks += 1 }) { frame in
    sent.append(frame)
    return replies.removeFirst()
  }
  precondition(checks == sent.count - 1)
  precondition(sent.suffix(2).map(\.ins) == [0xC0, 0xC0])
  precondition(sent.suffix(2).map(\.le) == [4, 2])
  precondition(answer.data.bytes == Data([1, 2]) && answer.statusWord == 0x9000)
}

for stopAfter in [3, 2, 1] {
  var active = true
  let replies: [(UInt8, UInt8)] = [(0x6C, 8), (0x61, 4), (0x6C, 2), (0x90, 0)]
  var sent = 0
  let result = Result {
    try ApduExchange.send(command, requireConnected: {
      if !active { throw NfcError(.sessionInvalidated, "Stopped") }
    }) { _ in
      let (sw1, sw2) = replies[sent]
      sent += 1
      if sent == stopAfter { active = false }
      return ApduReply(data: Data(), sw1: sw1, sw2: sw2)
    }
  }
  precondition(sent == stopAfter, "Stopped after \(stopAfter) APDUs but sent \(sent)")
  guard case .failure(let error as NfcError) = result, error.code == .sessionInvalidated else {
    fatalError("Expected session-invalidated")
  }
}

var batch = DiscoveryBatch(requiredTechnology: .isoDep)
precondition(!batch.accept([.ndef]) && batch.shouldRestart)
precondition(batch.accept([.isoDep]) && !batch.shouldRestart)
precondition(!batch.accept([.ndef]) && !batch.shouldRestart)
var unfiltered = DiscoveryBatch(requiredTechnology: nil)
precondition(unfiltered.accept([]) && !unfiltered.shouldRestart)
func frames(_ count: Int, _ size: Int) -> [ArrayBuffer] {
  Array(repeating: ArrayBuffer(bytes: Data(count: size)), count: count)
}
precondition((try? FrameBatch(frames(257, 0))) == nil)
precondition((try? FrameBatch(frames(2, 524289))) == nil)
let boundary = try FrameBatch(frames(256, 4096))
var calls = 0
do {
  _ = try boundary.exchange(requireConnected: {
    if calls > 0 { throw NfcError(.sessionInvalidated, "Stopped") }
  }) { frame in
    calls += 1
    return frame
  }
  fatalError("A stopped session should reject the batch")
} catch let error as NfcError {
  precondition(error.code == .sessionInvalidated && calls == 1)
}
print("Swift NFC regressions passed")
