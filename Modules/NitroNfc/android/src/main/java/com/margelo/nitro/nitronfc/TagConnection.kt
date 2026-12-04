package com.margelo.nitro.nitronfc

import android.nfc.tech.TagTechnology
import java.io.IOException

/**
 * Tracks which technology of one tag is connected. Android connects one technology of a tag at a
 * time, so connecting a handle first closes the tag's other connected handle.
 *
 * Every method except [isConnected] runs on [NfcIoExecutor].
 *
 * @param isOwnerActive Whether the session that discovered the tag is still active. Tags from
 *   intents have no session and are always active.
 */
internal class TagConnection(private val isOwnerActive: () -> Boolean) {
  @Volatile
  private var connected: TagTechnology? = null

  fun isConnected(technology: TagTechnology): Boolean {
    return connected === technology
  }

  fun connect(technology: TagTechnology) {
    requireOwnerActive()
    val current = connected
    if (current === technology) return
    if (current != null) closeStale(current)
    connected = null
    technology.connect()
    connected = technology
  }

  fun close(technology: TagTechnology) {
    if (connected !== technology) return
    connected = null
    technology.close()
  }

  /** Reconnects a technology whose tag stopped answering, such as after a NAKed command. */
  fun reconnect(technology: TagTechnology) {
    requireOwnerActive()
    closeStale(technology)
    connected = null
    technology.connect()
    connected = technology
  }

  fun requireConnected(technology: TagTechnology) {
    requireOwnerActive()
    if (connected !== technology) {
      throw NfcException(NfcErrorCode.NOT_CONNECTED, "Call connect() on this handle before its I/O.")
    }
  }

  /** Closes whatever is connected, when the owning session stops. */
  fun closeAll() {
    val current = connected ?: return
    connected = null
    closeStale(current)
  }

  private fun requireOwnerActive() {
    if (!isOwnerActive()) {
      throw NfcException(NfcErrorCode.SESSION_INVALIDATED, "The reader session that discovered this tag has stopped.")
    }
  }

  private fun closeStale(technology: TagTechnology) {
    try {
      technology.close()
    } catch (error: IOException) {
      // The connection is being replaced or discarded; a tag that already left cannot be closed.
    }
  }
}
