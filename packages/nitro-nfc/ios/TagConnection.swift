internal import Foundation

/// Tracks which technology handle of one tag is connected. CoreNFC connects to one tag of a session
/// at a time and has no per-technology connection, so connecting a handle makes it the tag's only
/// connected handle, and connects the tag itself only when another tag of the session is connected.
///
/// Every method except `isConnected` runs on the I/O queue. CoreNFC cannot wake a tag that a
/// rejected command halted, because connecting to the connected tag again has no effect, so there is
/// no reconnect as on Android.
final class TagConnection {
  let tag: PlatformTag
  private let owner: HybridNfcReaderSession
  private let generation: Int
  private let lock = NSLock()
  /// Weak, because the handle owns this connection. A strong reference would keep a connected handle
  /// that JavaScript dropped, and with it the session, whose `deinit` frees the reader after a reload.
  private weak var connected: AnyObject?

  /// - Parameter generation: The polling generation of `owner` that discovered the tag. Restarting
  ///   polling invalidates the tags of earlier generations.
  init(tag: PlatformTag, owner: HybridNfcReaderSession, generation: Int) {
    self.tag = tag
    self.owner = owner
    self.generation = generation
  }

  func isConnected(_ handle: AnyObject) -> Bool {
    return lock.withLock { connected === handle } && owner.isTagUsable(generation: generation)
      && owner.isTagConnected(tag)
  }

  func connect(_ handle: AnyObject) throws {
    try owner.requireTagUsable(generation: generation)
    if !owner.isTagConnected(tag) {
      lock.withLock { connected = nil }
      try owner.connectTag(tag)
    }
    lock.withLock { connected = handle }
  }

  /// CoreNFC cannot disconnect a tag, so closing only forgets the handle.
  func close(_ handle: AnyObject) {
    lock.withLock {
      if connected === handle { connected = nil }
    }
  }

  func requireConnected(_ handle: AnyObject) throws {
    try owner.requireTagUsable(generation: generation)
    guard lock.withLock({ connected === handle }) else {
      throw NfcError(.notConnected, "Call connect() on this handle before its I/O.")
    }
    guard owner.isTagConnected(tag) else {
      throw NfcError(
        .notConnected,
        "The tag is no longer connected: it was lost, or another tag of this session was connected since. "
          + "Call connect() on this handle again."
      )
    }
  }

  /// Forgets that the tag is connected after CoreNFC reported it lost or disconnected, so the next
  /// `connect` connects it again.
  func forgetPlatformConnection() {
    owner.forgetConnectedTag(tag)
  }
}
