package com.margelo.nitro.nitronfc

import java.util.concurrent.Executor
import java.util.concurrent.Executors

/**
 * The one thread that performs all radio I/O. The NFC controller talks to one tag at a time, so a
 * single thread serializes commands in call order and keeps blocking I/O off the JavaScript
 * (main) thread.
 */
internal object NfcIoExecutor : Executor {
  private val executor = Executors.newSingleThreadExecutor { runnable ->
    val thread = Thread(runnable, "nitro-nfc-io")
    thread.isDaemon = true
    thread
  }

  override fun execute(command: Runnable) {
    executor.execute(command)
  }
}
