internal import CoreNFC
internal import Foundation

/// The NDEF state of a tag, read before the tag is delivered so that `Ndef`'s synchronous properties
/// and `cachedMessage` work as on Android, where the platform reads NDEF during discovery.
struct NdefDiscovery {
  let status: NFCNDEFStatus
  let capacity: Int
  let message: NdefMessage?

  /// Connects to `tag` and reads its NDEF status and message. Returns `nil` when the tag holds no
  /// NDEF data or left the field. Call only on the I/O queue.
  static func probe(_ tag: PlatformTag, in session: HybridNfcReaderSession) -> NdefDiscovery? {
    do {
      try session.connectTag(tag)
      let ndefTag = tag.ndefTag
      let (status, capacity) = try ndefTag.queryNDEFStatusBlocking()
      guard status != .notSupported else { return nil }
      // A tag whose message cannot be read still offers Ndef, as on Android.
      let message = (try? ndefTag.readNDEFBlocking()) ?? nil
      return NdefDiscovery(status: status, capacity: capacity, message: message?.toNitro())
    } catch {
      return nil
    }
  }
}
