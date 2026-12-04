package com.margelo.nitro.nitronfc

import android.os.Handler
import android.os.Looper
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

/**
 * Measures radio operations for `Nfc.addOnIoTimingListener`. Nothing is measured while there is no
 * listener.
 *
 * [measure] wraps one handle operation on [NfcIoExecutor]; [frame] wraps each radio exchange inside it.
 * The frame list is plain state because the single NFC thread runs one operation at a time.
 */
internal object IoTimingRecorder {
  private val listeners = ListenerSet<Callback<(timing: NfcIoTiming) -> Unit>>()
  private val mainHandler = Handler(Looper.getMainLooper())
  private var frames: MutableList<Double>? = null

  val isRecording: Boolean
    get() = !listeners.isEmpty

  fun addListener(listener: Callback<(timing: NfcIoTiming) -> Unit>): ListenerSubscription {
    return listeners.add(listener)
  }

  /** A timestamp to pass to [measure], taken on the calling thread, or 0 when not recording. */
  fun callTimestamp(): Long {
    return if (isRecording) System.nanoTime() else 0L
  }

  /** Runs [block] on the NFC thread and reports its timing when a listener exists. */
  fun <R> measure(technology: NfcTechnology, operation: String, calledAtNanos: Long, block: () -> R): R {
    if (!isRecording || calledAtNanos == 0L) return block()
    val startedAt = System.nanoTime()
    val recordedFrames = mutableListOf<Double>()
    frames = recordedFrames
    var succeeded = false
    try {
      val result = block()
      succeeded = true
      return result
    } finally {
      frames = null
      val endedAt = System.nanoTime()
      val timing = NfcIoTiming(
        technology,
        operation,
        millisecondsBetween(calledAtNanos, startedAt),
        millisecondsBetween(startedAt, endedAt),
        recordedFrames.toDoubleArray(),
        succeeded,
      )
      mainHandler.post {
        for (listener in listeners.snapshot) listener.callAndForget(timing)
      }
    }
  }

  /** Runs one radio exchange and records its duration in the current [measure], if any. */
  fun <R> frame(exchange: () -> R): R {
    val recordedFrames = frames ?: return exchange()
    val startedAt = System.nanoTime()
    try {
      return exchange()
    } finally {
      recordedFrames.add(millisecondsBetween(startedAt, System.nanoTime()))
    }
  }

  private fun millisecondsBetween(startNanos: Long, endNanos: Long): Double {
    return (endNanos - startNanos) / 1_000_000.0
  }
}
