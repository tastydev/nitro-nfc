internal import NitroModules
internal import NitroModulesCxx

/// Android only: `NfcTag.getNfcB()` always returns `nil` on iOS, so this is never created.
final class HybridNfcB: HybridNfcBSpec {
  var technology: NfcTechnology { return .nfcb }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var applicationData: ArrayBuffer { return ArrayBuffer.empty() }
  var protocolInfo: ArrayBuffer { return ArrayBuffer.empty() }

  func connect() throws -> any Promise<Void> { throw NfcError.androidOnly("NfcB.connect") }
  func close() throws -> any Promise<Void> { throw NfcError.androidOnly("NfcB.close") }
  func transceive(data: ArrayBuffer, timingId: String?) throws -> any Promise<ArrayBuffer> { throw NfcError.androidOnly("NfcB.transceive") }
  func transceiveMany(commands: [ArrayBuffer], timingId: String?) throws -> any Promise<[ArrayBuffer]> { throw NfcError.androidOnly("NfcB.transceiveMany") }
}
