internal import NitroModules
#if os(iOS)
import CoreNFC
#endif

/// The `Nfc` root on iOS.
///
/// iOS phase TODO:
/// - `getLaunchMessage()` / `addOnBackgroundNdefListener`: read `NSUserActivity.ndefMessagePayload`
///   from background tag reading, forwarded by the app's `SceneDelegate.scene(_:continue:)`.
final class HybridNfc: HybridNfcSpec {
  static var isSupported: Bool {
    #if os(iOS)
    return NFCTagReaderSession.readingAvailable
    #else
    return false
    #endif
  }

  /// CoreNFC cannot read MIFARE Classic.
  static var isMifareClassicSupported: Bool {
    return false
  }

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
    return nil
  }

  /// iOS delivers only the launch message, never a tag.
  static func getLaunchTag() throws -> (any HybridNfcTagSpec)? {
    return nil
  }

  static func clearLaunch() throws {}

  static func addOnBackgroundNdefListener(
    listener: any Callback<(NdefMessage, (any HybridNfcTagSpec)?), Void>
  ) throws -> ListenerSubscription {
    return ListenerSubscription(remove: .native {})
  }

  /// iOS phase TODO: time each CoreNFC command on the session queue, like the Android `IoTimingRecorder`.
  static func addOnIoTimingListener(listener: any Callback<(NfcIoTiming), Void>) throws -> ListenerSubscription {
    return ListenerSubscription(remove: .native {})
  }
}
