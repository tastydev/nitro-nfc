internal import CoreNFC
internal import NitroModules

/// The `Nfc` root on iOS. Every member is static.
final class HybridNfc: HybridNfcSpec {
  static let isSupported: Bool = NFCTagReaderSession.readingAvailable

  /// CoreNFC cannot read MIFARE Classic.
  static let isMifareClassicSupported = false

  /// NFC cannot be turned off on iOS.
  static func isEnabled() throws -> Bool {
    return isSupported
  }

  /// iOS has no NFC settings screen.
  static func openSettings() throws {}

  /// The adapter state never changes on iOS, so the listener never fires.
  static func addOnAdapterStateChangedListener(listener: any Callback<(NfcAdapterState), Void>) throws -> ListenerSubscription {
    return ListenerSubscription(remove: .native {})
  }

  static func createReaderSession(options: NfcReaderSessionOptions) throws -> (any HybridNfcReaderSessionSpec) {
    return try HybridNfcReaderSession(options: options)
  }

  /// Android 14+ only.
  static func getAntennaInfo() throws -> NfcAntennaInfo? {
    return nil
  }

  static func getLaunchMessage() throws -> NdefMessage? {
    return BackgroundNdefDispatcher.launchMessage()
  }

  /// iOS delivers only the launch message, never a tag.
  static func getLaunchTag() throws -> (any HybridNfcTagSpec)? {
    return nil
  }

  static func clearLaunch() throws {
    BackgroundNdefDispatcher.clearLaunch()
  }

  static func addOnBackgroundNdefListener(
    listener: any Callback<(NdefMessage, (any HybridNfcTagSpec)?), Void>
  ) throws -> ListenerSubscription {
    return BackgroundNdefDispatcher.addListener(listener)
  }

  static func addOnIoTimingListener(listener: any Callback<(NfcIoTiming), Void>) throws -> ListenerSubscription {
    return IoTimingRecorder.addListener(listener)
  }
}
