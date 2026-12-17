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
      val wasConnected = isConnected
      connection.connect(platform)
      applyTimeout(closeOnFailure = !wasConnected)
    }
  }

  fun close(): Promise<Unit> {
    return submit("close") { connection.close(platform) }
  }

  /** Stores the timeout and applies it now when connected; [connect] re-applies it after Android resets it on close. */
  fun setTimeout(timeoutMs: Double): Promise<Unit> {
    return submit<Unit>("setTimeout") {
      val value = NumberArguments.toInt(timeoutMs, "The timeout", 1, Int.MAX_VALUE)
      if (connection.isConnected(platform)) timeoutTechnology?.set(value)
      configuredTimeoutMs = value
    }
  }

  fun requireConnected() = connection.requireConnected(platform)

  /** Runs [block] on the I/O thread once the handle is connected. */
  fun <R> run(operation: String, timingId: String? = null, block: (T) -> R): Promise<R> {
    return submit(operation, timingId) {
      requireConnected()
      block(platform)
    }
  }

  fun transceive(data: ArrayBuffer, timingId: String?, exchange: (T, ByteArray) -> ByteArray): Promise<ArrayBuffer> {
    val frame = data.toByteArray()
    return run("transceive", timingId) { ArrayBuffer.copy(IoTimingRecorder.frame { exchange(it, frame) }) }
  }

  fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?, exchange: (T, ByteArray) -> ByteArray): Promise<Array<ArrayBuffer>> {
    if (commands.size > 256 || commands.sumOf { it.size.toLong() } > 1_048_576L) {
      return Promise.rejected(NfcException(NfcErrorCode.INVALID_ARGUMENT, "A batch accepts up to 256 frames and 1 MiB."))
    }
    val frames = commands.map { it.toByteArray() }
    return run("transceiveMany", timingId) { exchangeBatch(frames, exchange) }
  }

  private fun exchangeBatch(frames: List<ByteArray>, exchange: (T, ByteArray) -> ByteArray): Array<ArrayBuffer> {
    return Array(frames.size) { index ->
      requireConnected()
      val response = IoTimingRecorder.frame { exchange(platform, frames[index]) }
      ArrayBuffer.copy(response)
    }
  }

  /** Reconnects after a command that leaves the tag halted. Call only on the I/O thread. */
  fun reconnect() {
    connection.reconnect(platform)
    applyTimeout(closeOnFailure = true)
  }

  private fun applyTimeout(closeOnFailure: Boolean) {
    val value = configuredTimeoutMs ?: return
    try {
      timeoutTechnology?.set(value)
    } catch (error: Throwable) {
      // Only roll back a connection opened by this call.
      if (closeOnFailure) runCatching { connection.close(platform) }
      throw error
    }
  }

  private fun <R> submit(operation: String, timingId: String? = null, block: () -> R): Promise<R> {
    val call = IoTimingRecorder.startCall(timingId)
    return Promise.parallel(NfcIoExecutor) {
      IoTimingRecorder.measure(technology, operation, call) {
        try {
          return@measure block()
        } catch (error: Throwable) {
          throw NfcException.fromPlatformError(error, operation)
        }
      }
    }
  }
}
