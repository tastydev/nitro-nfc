internal import CoreNFC
internal import Foundation
internal import NitroModules

/// A reader session on iOS: an `NFCTagReaderSession`, or an `NFCNDEFReaderSession` with `ndefOnly`,
/// and the system sheet that comes with it. This object owns the options, the listeners and the
/// CoreNFC session. A session moves forward only: idle, active, stopped.
///
/// JavaScript calls arrive on the main thread, CoreNFC callbacks on `NfcIoQueue.session`, and tag
/// connections are made on `NfcIoQueue.io`; `lock` guards the state they share.
final class HybridNfcReaderSession: HybridNfcReaderSessionSpec {
  private enum State {
    case idle
    case active
    case stopped
  }

  /// The session that holds the system reader. It is weak so that a session JavaScript no longer
  /// holds, such as after a reload destroyed its runtime, is released and its `deinit` frees the reader.
  private static let activeLock = NSLock()
  private static weak var activeSession: HybridNfcReaderSession?

  private let options: NfcReaderSessionOptions
  private let delegate = ReaderSessionDelegate()
  private let tagListeners = ListenerSet<any Callback<((any HybridNfcTagSpec)), Void>>()
  private let invalidatedListeners = ListenerSet<any Callback<(NfcSessionInvalidationReason, String), Void>>()
  private let lock = NSLock()
  private var state = State.idle
  private var alertMessage: String?
  private var platformSession: PlatformReaderSession?
  private var pendingStart: (any Promise<Void>)?
  private var pollingGeneration = 0
  /// The tag CoreNFC is connected to. Guarded by `lock`, so `isConnected` can read it on the JavaScript
  /// thread; only the I/O queue connects tags.
  private weak var connectedTag: AnyObject?

  init(options: NfcReaderSessionOptions) throws {
    self.options = options
    self.alertMessage = options.alertMessage
    try super.init()
    delegate.owner = self
  }

  deinit {
    // Nothing references this session anymore, so it can never be stopped from JavaScript.
    if state == .active { platformSession?.invalidate(errorMessage: nil) }
  }

  var isActive: Bool {
    return lock.withLock { state == .active }
  }

  func start() throws -> any Promise<Void> {
    let current = lock.withLock { (state: state, pendingStart: pendingStart) }
    switch current.state {
    case .active:
      return current.pendingStart ?? .resolved()
    case .stopped:
      return .rejected(with: NfcError(.sessionInvalidated, "This session has stopped. Create a new one to read again."))
    case .idle:
      break
    }
    do {
      try requireReady()
      let session = try makePlatformSession()
      try claimSystemReader()
      let promise: any Promise<Void> = .pending()
      let message = lock.withLock { () -> String? in
        state = .active
        platformSession = session
        pendingStart = promise
        return alertMessage
      }
      session.begin(alertMessage: message)
      return promise
    } catch {
      return .rejected(with: error)
    }
  }

  func stop(errorMessage: String?) throws {
    let ended = lock.withLock { () -> (session: PlatformReaderSession?, pendingStart: (any Promise<Void>)?) in
      let session = state == .active ? platformSession : nil
      let pending = pendingStart
      state = .stopped
      pendingStart = nil
      return (session, pending)
    }
    releaseSystemReader()
    ended.pendingStart?.reject(error: NfcError(.sessionInvalidated, "The session stopped before the reader was ready."))
    ended.session?.invalidate(errorMessage: errorMessage)
  }

  func restartPolling() throws {
    let session = lock.withLock { () -> PlatformReaderSession? in
      guard state == .active, pendingStart == nil else { return nil }
      // The tags discovered so far become invalid.
      pollingGeneration += 1
      return platformSession
    }
    guard let session else { return }
    lock.withLock { connectedTag = nil }
    session.restartPolling()
  }

  func setAlertMessage(message: String) throws {
    let session = lock.withLock { () -> PlatformReaderSession? in
      alertMessage = message
      return state == .active ? platformSession : nil
    }
    session?.setAlertMessage(message)
  }

  func addOnTagDiscoveredListener(listener: any Callback<((any HybridNfcTagSpec)), Void>) throws -> ListenerSubscription {
    return tagListeners.add(listener)
  }

  func addOnInvalidatedListener(
    listener: any Callback<(NfcSessionInvalidationReason, String), Void>
  ) throws -> ListenerSubscription {
    return invalidatedListeners.add(listener)
  }

  // MARK: Tags of this session

  func isTagUsable(generation: Int) -> Bool {
    return lock.withLock { state == .active && pollingGeneration == generation }
  }

  /// Throws when the session that discovered a tag has stopped, or restarted polling since.
  func requireTagUsable(generation: Int) throws {
    let current = lock.withLock { (state: state, generation: pollingGeneration) }
    guard current.state == .active else {
      throw NfcError(.sessionInvalidated, "The reader session that discovered this tag has stopped.")
    }
    guard current.generation == generation else {
      throw NfcError(.tagLost, "Polling restarted after this tag was discovered. Discover it again.")
    }
  }

  /// Whether CoreNFC is connected to `tag`.
  func isTagConnected(_ tag: PlatformTag) -> Bool {
    return lock.withLock { connectedTag === tag.object }
  }

  /// Connects CoreNFC to `tag`, which disconnects the session's other tag. Call only on the I/O queue.
  func connectTag(_ tag: PlatformTag) throws {
    let session = lock.withLock { () -> PlatformReaderSession? in
      connectedTag = nil
      return state == .active ? platformSession : nil
    }
    guard let session else {
      throw NfcError(.sessionInvalidated, "The reader session that discovered this tag has stopped.")
    }
    try session.connect(to: tag)
    lock.withLock { connectedTag = tag.object }
  }

  /// Forgets that CoreNFC is connected to `tag`.
  func forgetConnectedTag(_ tag: PlatformTag) {
    lock.withLock {
      if connectedTag === tag.object { connectedTag = nil }
    }
  }

  // MARK: CoreNFC callbacks, on the session queue

  func platformSessionDidBecomeActive() {
    let pending = lock.withLock { () -> (any Promise<Void>)? in
      let pending = pendingStart
      pendingStart = nil
      return pending
    }
    pending?.resolve()
  }

  func platformSessionDidInvalidate(_ error: any Error) {
    let ended = lock.withLock { () -> (wasActive: Bool, pendingStart: (any Promise<Void>)?) in
      // After stop(), the app ended the session itself.
      guard state == .active else { return (false, nil) }
      let pending = pendingStart
      state = .stopped
      pendingStart = nil
      return (true, pending)
    }
    guard ended.wasActive else { return }
    releaseSystemReader()
    if let pendingStart = ended.pendingStart {
      // The session never became active, for example because the entitlement is missing.
      pendingStart.reject(error: NfcError.fromPlatformError(error, operation: "start"))
      return
    }
    let reason = NfcSessionInvalidationReason(platformError: error)
    let message = (error as NSError).localizedDescription
    for listener in invalidatedListeners.snapshot {
      listener.callAndForget((reason, message))
    }
  }

  /// CoreNFC stops polling after each detection, so a detection without a tag to deliver restarts it;
  /// otherwise the sheet would wait for the session timeout.
  func platformSessionDidDetect(_ tags: [PlatformTag]) {
    let generation = lock.withLock { state == .active ? pollingGeneration : nil }
    guard let generation else { return }
    guard !tags.isEmpty else {
      try? restartPolling()
      return
    }
    let readsNdef = options.ndefOnly == true || !options.skipNdefCheck
    NfcIoQueue.io.async {
      var batch = DiscoveryBatch(requiredTechnology: self.options.requiredTechnology)
      for tag in tags {
        guard self.isTagUsable(generation: generation) else { return }
        let ndef = readsNdef ? NdefDiscovery.probe(tag, in: self) : nil
        // The probe blocks on the radio; the app may have stopped the session or restarted polling since.
        guard self.isTagUsable(generation: generation) else { return }
        guard let hybridTag = try? HybridNfcTag(tag: tag, ndef: ndef, owner: self, generation: generation) else {
          continue
        }
        guard batch.accept(hybridTag.technologies) else { continue }
        for listener in self.tagListeners.snapshot {
          listener.callAndForget(hybridTag)
        }
      }
      if batch.shouldRestart && self.isTagUsable(generation: generation) {
        try? self.restartPolling()
      }
    }
  }

  // MARK: Starting

  private func requireReady() throws {
    let readingAvailable =
      options.ndefOnly == true ? NFCNDEFReaderSession.readingAvailable : NFCTagReaderSession.readingAvailable
    guard readingAvailable else {
      throw NfcError(.notSupported, "This device cannot read NFC tags.")
    }
    let usageDescription = Bundle.main.object(forInfoDictionaryKey: "NFCReaderUsageDescription") as? String
    guard let usageDescription, !usageDescription.isEmpty else {
      throw NfcError(.notSupported, "Add NFCReaderUsageDescription to the app's Info.plist to read NFC tags.")
    }
    guard !options.technologies.isEmpty else {
      throw NfcError(.invalidArgument, "technologies must name at least one technology to poll.")
    }
  }

  private func makePlatformSession() throws -> PlatformReaderSession {
    if options.ndefOnly == true {
      return .ndef(NFCNDEFReaderSession(delegate: delegate, queue: NfcIoQueue.session, invalidateAfterFirstRead: false))
    }
    let polling = try options.toPollingOption()
    guard let session = NFCTagReaderSession(pollingOption: polling, delegate: delegate, queue: NfcIoQueue.session) else {
      throw NfcError(.notSupported, "CoreNFC could not create a tag reader session.")
    }
    return .tag(session)
  }

  /// iOS runs one reader session at a time and would queue the next one, so a second session is
  /// refused, as on Android.
  private func claimSystemReader() throws {
    try Self.activeLock.withLock {
      if let current = Self.activeSession, current !== self, current.isActive {
        throw NfcError(.sessionActive, "Another reader session is active. Stop it before starting a new one.")
      }
      Self.activeSession = self
    }
  }

  private func releaseSystemReader() {
    Self.activeLock.withLock {
      if Self.activeSession === self { Self.activeSession = nil }
    }
  }
}
