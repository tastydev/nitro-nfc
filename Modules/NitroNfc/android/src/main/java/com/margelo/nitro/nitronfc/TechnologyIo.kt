package com.margelo.nitro.nitronfc

import android.nfc.tech.TagTechnology
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/**
 * The shared I/O of one technology handle: connection state, the persistent transceive timeout,
 * and running work on [NfcIoExecutor] with errors mapped to [NfcException] and timing reported to
 * [IoTimingRecorder].
 *
 * JavaScript-owned [ArrayBuffer]s are copied on the calling thread before work moves to the I/O
 * thread.
 */
internal class TechnologyIo<T : TagTechnology>(
  val platform: T,
  private val technology: NfcTechnology,
  private val connection: TagConnection,
  private val timeoutTechnology: TimeoutTechnology? = null,
) {
  @Volatile
  private var configuredTimeoutMs: Int? = null
  private val defaultTimeoutMs: Int by lazy { timeoutTechnology?.get() ?: 0 }

  val isConnected: Boolean
    get() = connection.isConnected(platform)

  /** The configured timeout, or the platform default. */
  val timeoutMs: Double
    get() = (configuredTimeoutMs ?: defaultTimeoutMs).toDouble()

  fun connect(): Promise<Unit> {
    return submit("connect") {
      connection.connect(platform)
      applyTimeout()
    }
  }

  fun close(): Promise<Unit> {
    return submit("close") { connection.close(platform) }
  }

  /** Stores the timeout and applies it now when connected; [connect] re-applies it after Android resets it on close. */
  fun setTimeout(timeoutMs: Double): Promise<Unit> {
    return submit<Unit>("setTimeout") {
      val value = NumberArguments.toInt(timeoutMs, "The timeout", 1, Int.MAX_VALUE)
      configuredTimeoutMs = value
      if (connection.isConnected(platform)) timeoutTechnology?.set(value)
    }
  }

  /** Runs [block] on the I/O thread once the handle is connected. */
  fun <R> run(operation: String, block: (T) -> R): Promise<R> {
    return submit(operation) {
      connection.requireConnected(platform)
      block(platform)
    }
  }

  fun transceive(data: ArrayBuffer, exchange: (T, ByteArray) -> ByteArray): Promise<ArrayBuffer> {
    val frame = data.toByteArray()
    return run("transceive") { ArrayBuffer.copy(IoTimingRecorder.frame { exchange(it, frame) }) }
  }

  fun transceiveMany(commands: Array<ArrayBuffer>, exchange: (T, ByteArray) -> ByteArray): Promise<Array<ArrayBuffer>> {
    val frames = commands.map { it.toByteArray() }
    return run("transceiveMany") { platform ->
      return@run frames.map { frame -> ArrayBuffer.copy(IoTimingRecorder.frame { exchange(platform, frame) }) }.toTypedArray()
    }
  }

  /** Reconnects after a command that leaves the tag halted. Call only on the I/O thread. */
  fun reconnect() {
    connection.reconnect(platform)
    applyTimeout()
  }

  private fun applyTimeout() {
    val value = configuredTimeoutMs ?: return
    timeoutTechnology?.set(value)
  }

  private fun <R> submit(operation: String, block: () -> R): Promise<R> {
    val calledAt = IoTimingRecorder.callTimestamp()
    return Promise.parallel(NfcIoExecutor) {
      IoTimingRecorder.measure(technology, operation, calledAt) {
        try {
          return@measure block()
        } catch (error: Throwable) {
          throw NfcException.fromPlatformError(error, operation)
        }
      }
    }
  }
}
