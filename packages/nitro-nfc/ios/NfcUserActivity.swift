internal import CoreNFC
public import Foundation

/// Hands the NDEF messages of iOS background tag reading to `nitro-nfc`.
///
/// When a tag carries a universal link of the app, iOS offers to open the app and delivers the tag's
/// NDEF message as a browsing-web `NSUserActivity` to the app's scene delegate. Forward those
/// activities from your `SceneDelegate`:
///
/// ```swift
/// import NitroNfc
///
/// final class SceneDelegate: NitroUISceneDelegate {
///   override func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
///     NfcUserActivity.handleLaunch(connectionOptions.userActivities)
///     super.scene(scene, willConnectTo: session, options: connectionOptions)
///   }
///
///   override func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
///     NfcUserActivity.handle(userActivity)
///     super.scene(scene, continue: userActivity)
///   }
/// }
/// ```
///
/// `super` hands the same activities to NitroUI, so a tag's universal link also reaches
/// `scene.initialURLs` and `scene.addOnOpenURLListener` of the window scene.
public enum NfcUserActivity {
  /// Takes the user activities that launched the app, from `scene(_:willConnectTo:options:)`. The
  /// NDEF message among them becomes `Nfc.getLaunchMessage()`.
  public static func handleLaunch(_ userActivities: Set<NSUserActivity>) {
    for activity in userActivities {
      if let message = ndefMessage(of: activity) {
        BackgroundNdefDispatcher.handleLaunch(message)
        return
      }
    }
  }

  /// Takes a user activity that reached the running app, from `scene(_:continue:)`, and delivers its
  /// NDEF message to `Nfc.addOnBackgroundNdefListener`.
  ///
  /// - Returns: Whether the activity carried a tag's NDEF message. `false` for an ordinary universal
  ///   link, which the app can then handle as usual.
  @discardableResult
  public static func handle(_ userActivity: NSUserActivity) -> Bool {
    guard let message = ndefMessage(of: userActivity) else { return false }
    BackgroundNdefDispatcher.handle(message)
    return true
  }

  /// iOS gives every browsing-web activity an NDEF message. One that didn't come from a tag, such as
  /// an ordinary universal link, holds a single `.empty` record, which Apple's sample also rejects.
  private static func ndefMessage(of activity: NSUserActivity) -> NFCNDEFMessage? {
    guard activity.activityType == NSUserActivityTypeBrowsingWeb else { return nil }
    let message = activity.ndefMessagePayload
    guard let first = message.records.first, first.typeNameFormat != .empty else { return nil }
    return message
  }
}
