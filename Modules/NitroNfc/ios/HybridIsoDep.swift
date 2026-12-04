internal import NitroModules

/// ISO-DEP access on iOS. iOS phase TODO: wrap `NFCISO7816Tag`. `transceive` parses raw bytes with
/// `NFCISO7816APDU(data:)`; `sendApdu` uses the structured `NFCISO7816APDU` initializer and follows
/// `61xx` / `6Cxx` like Android. Responses are the data followed by SW1 and SW2. `historicalBytes`
/// and `initialSelectedAid` come from the tag; `hiLayerResponse` stays `nil`.
final class HybridIsoDep: HybridIsoDepSpec {
  var technology: NfcTechnology { return .isodep }
  var isConnected: Bool { return false }
  var maxTransceiveLength: Double { return 0 }
  var historicalBytes: ArrayBuffer? { return nil }
  var hiLayerResponse: ArrayBuffer? { return nil }
  var initialSelectedAid: String? { return nil }
  var isExtendedLengthApduSupported: Bool { return false }
  var timeout: Double { return 0 }

  func connect() throws -> any Promise<Void> { throw NfcNotImplemented.error("IsoDep.connect") }
  func close() throws -> any Promise<Void> { throw NfcNotImplemented.error("IsoDep.close") }
  func transceive(data: ArrayBuffer) throws -> any Promise<ArrayBuffer> { throw NfcNotImplemented.error("IsoDep.transceive") }
  func transceiveMany(commands: [ArrayBuffer]) throws -> any Promise<[ArrayBuffer]> { throw NfcNotImplemented.error("IsoDep.transceiveMany") }
  func setTimeout(timeoutMs: Double) throws -> any Promise<Void> { throw NfcNotImplemented.error("IsoDep.setTimeout") }
  func sendApdu(command: ApduCommand) throws -> any Promise<ApduResponse> { throw NfcNotImplemented.error("IsoDep.sendApdu") }
}
