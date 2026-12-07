package com.margelo.nitro.nitronfc

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources

/**
 * Additive listeners with immutable snapshots: adding or removing replaces the list, and emitters
 * iterate the snapshot they read, so no lock is held while JavaScript callbacks run.
 *
 * JavaScript listeners belong to the runtime that added them. A reload or a finished Activity closes
 * that runtime without running React cleanups, so [close] then drops every listener. This relies on
 * the SDK-internal `RuntimeResources`; see "Runtime lifetime on Android" in the module README.
 *
 * A set holds either JavaScript listeners, added with [add], or native ones, added with
 * [addRemovable], never both: [close] would drop the native listeners with the runtime.
 *
 * @param onActiveChanged Called when the set gains its first listener (`true`) or loses its last
 *   one (`false`), for example to register or unregister a broadcast receiver.
 */
internal class ListenerSet<T : Any>(private val onActiveChanged: (Boolean) -> Unit = {}) : AutoCloseable {
  @Volatile
  private var listeners: List<T> = emptyList()

  val snapshot: List<T>
    get() = listeners

  val isEmpty: Boolean
    get() = listeners.isEmpty()

  /** Adds a JavaScript listener and returns its subscription. Main thread only. */
  fun add(listener: T): ListenerSubscription {
    RuntimeResources.register(this)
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
    if (wasEmpty) {
      try {
        onActiveChanged(true)
      } catch (error: Throwable) {
        // Leaves the set empty, so the next add activates it again.
        listeners = listeners - listener
        throw error
      }
    }
    return {
      val before = listeners
      listeners = before - listener
      if (before.isNotEmpty() && listeners.isEmpty()) onActiveChanged(false)
    }
  }

  /** Removes every listener. Called on the main thread when the runtime that added them closes. */
  override fun close() {
    val before = listeners
    listeners = emptyList()
    if (before.isNotEmpty()) onActiveChanged(false)
  }
}
