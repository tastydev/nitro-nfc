package com.margelo.nitro.nitronfc

import com.margelo.nitro.core.Callback

/**
 * Additive listeners with immutable snapshots: adding or removing replaces the list, and emitters
 * iterate the snapshot they read, so no lock is held while JavaScript callbacks run.
 *
 * @param onActiveChanged Called when the set gains its first listener (`true`) or loses its last
 *   one (`false`), for example to register or unregister a broadcast receiver.
 */
internal class ListenerSet<T : Any>(private val onActiveChanged: (Boolean) -> Unit = {}) {
  @Volatile
  private var listeners: List<T> = emptyList()

  val snapshot: List<T>
    get() = listeners

  val isEmpty: Boolean
    get() = listeners.isEmpty()

  /** Adds a JavaScript listener and returns its subscription. */
  fun add(listener: T): ListenerSubscription {
    val remove = addRemovable(listener)
    val callback: Callback<() -> Unit> = Callback.native<() -> Unit> {
      remove()
      Unit
    }
    return ListenerSubscription(callback)
  }

  /** Adds a listener and returns the function that removes it. */
  fun addRemovable(listener: T): () -> Unit {
    val wasEmpty = listeners.isEmpty()
    listeners = listeners + listener
    if (wasEmpty) onActiveChanged(true)
    return {
      val before = listeners
      listeners = before - listener
      if (before.isNotEmpty() && listeners.isEmpty()) onActiveChanged(false)
    }
  }
}
