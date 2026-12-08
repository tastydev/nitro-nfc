internal import Foundation
internal import NitroModules

/// Additive listeners with immutable snapshots: emitters iterate the snapshot they read, so no lock
/// is held while JavaScript callbacks are scheduled.
///
/// iOS has no hook for a JavaScript runtime closing, so listeners of a runtime that a reload
/// destroyed stay until their subscription is removed. nitro-core drops calls into a destroyed
/// runtime and only logs them.
final class ListenerSet<Listener>: @unchecked Sendable {
  private let lock = NSLock()
  private var entries: [(id: Int, listener: Listener)] = []
  private var nextId = 0

  var snapshot: [Listener] {
    return lock.withLock { entries.map { $0.listener } }
  }

  var isEmpty: Bool {
    return lock.withLock { entries.isEmpty }
  }

  /// Adds a listener and returns the subscription that removes it.
  func add(_ listener: Listener) -> ListenerSubscription {
    let id = lock.withLock { () -> Int in
      let id = nextId
      nextId += 1
      entries.append((id: id, listener: listener))
      return id
    }
    return ListenerSubscription(remove: .native { [weak self] in
      self?.remove(id)
    })
  }

  private func remove(_ id: Int) {
    lock.withLock { entries.removeAll { $0.id == id } }
  }
}
