package com.margelo.nitro.nitronfc

/** The lifecycle of a reader session. A session moves forward only: idle, active, stopped. */
internal enum class ReaderSessionState {
  IDLE,
  ACTIVE,
  STOPPED,
}
