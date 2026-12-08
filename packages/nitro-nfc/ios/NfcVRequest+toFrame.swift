internal import Foundation
internal import NitroModules

extension NfcVRequest {
  /// Builds the raw ISO 15693 frame: flags, command, the UID when the Address flag is set, then the
  /// parameters. `sendRequest` sends it verbatim, so the UID is inserted here, as on Android. Call on
  /// the JavaScript thread, which owns the data buffer.
  func toFrame(uid: Data) throws -> Data {
    let flagsByte = try NumberArguments.toByte(flags, "The request flags")
    let commandByte = try NumberArguments.toByte(command, "The command code")
    let address = flagsByte & NfcVCommands.flagAddress != 0 ? uid : Data()
    return Data([flagsByte, commandByte]) + address + data.copiedData()
  }
}
