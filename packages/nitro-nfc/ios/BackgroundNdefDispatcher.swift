internal import CoreNFC
internal import Foundation
internal import NitroModules

/// Holds the NDEF message of the tag that launched the app and delivers the ones that reach the
/// running app, both from iOS background tag reading. The app's scene delegate hands them over through
/// `NfcUserActivity`. iOS delivers only the message, never a tag.
///
/// Messages stay CoreNFC objects until JavaScript asks, as on Android.
enum BackgroundNdefDispatcher {
  private typealias Listener = any Callback<(NdefMessage, (any HybridNfcTagSpec)?), Void>

  private static let lock = NSLock()
  private static let listeners = ListenerSet<Listener>()
  private static var launch: NFCNDEFMessage?
  private static var pending: NFCNDEFMessage?

  /// Keeps the message of the tag that launched the app.
  static func handleLaunch(_ message: NFCNDEFMessage) {
    lock.withLock { launch = message }
  }

  /// Delivers a message to the listeners, or keeps the newest one for the first listener.
  static func handle(_ message: NFCNDEFMessage) {
    let delivered = lock.withLock { () -> [Listener] in
      let snapshot = listeners.snapshot
      if snapshot.isEmpty { pending = message }
      return snapshot
    }
    guard !delivered.isEmpty else { return }
    let nitroMessage = message.toNitro()
    for listener in delivered {
      emit(nitroMessage, to: listener)
    }
  }

  static func launchMessage() -> NdefMessage? {
    return lock.withLock { launch }?.toNitro()
  }

  static func clearLaunch() {
    lock.withLock { launch = nil }
  }

  /// Adds a listener and hands it the newest message that arrived while there was none.
  static func addListener(_ listener: any Callback<(NdefMessage, (any HybridNfcTagSpec)?), Void>) -> ListenerSubscription {
    let (subscription, message) = lock.withLock { () -> (ListenerSubscription, NFCNDEFMessage?) in
      let message = pending
      pending = nil
      return (listeners.add(listener), message)
    }
    if let message { emit(message.toNitro(), to: listener) }
    return subscription
  }

  private static func emit(_ message: NdefMessage, to listener: Listener) {
    let noTag: (any HybridNfcTagSpec)? = nil
    listener.callAndForget((message, noTag))
  }
}
