package com.margelo.nitro.nitronfc

import android.os.Handler
import android.os.Looper
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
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

  /** When an operation was called, and by which runtime. */
  class Call(val calledAtNanos: Long, val runtimeGeneration: Long, val timingId: String?)

  /** The [Call] to pass to [measure], taken on the calling (main) thread, or `null` when not recording. */
  fun startCall(timingId: String? = null): Call? {
    return if (isRecording) Call(System.nanoTime(), RuntimeResources.generation, timingId) else null
  }

  /** Runs [block] on the NFC thread and reports its timing when a listener exists. */
  fun <R> measure(technology: NfcTechnology, operation: String, call: Call?, block: () -> R): R {
    if (!isRecording || call == null) return block()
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
        millisecondsBetween(call.calledAtNanos, startedAt),
        millisecondsBetween(startedAt, endedAt),
        recordedFrames.toDoubleArray(),
        succeeded,
        call.timingId,
      )
      mainHandler.post {
        // After a reload the listeners belong to a runtime that did not call this operation.
        if (RuntimeResources.generation != call.runtimeGeneration) return@post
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
