package com.margelo.nitro.nitronfc

import android.content.Intent
import android.nfc.Tag
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.core.callAndForget

/**
 * Holds the tag that launched the app and delivers NFC intents that reach the running app while no
 * reader session is active. Tags from intents belong to no session, so their I/O works until they
 * leave the field or the runtime that received them closes. Runs on the main thread.
 */
internal object BackgroundNdefDispatcher : AutoCloseable {
  /** Older tags are out of range anyway. */
  private const val MAX_DELIVERED_TAGS = 8

  private val listeners = ListenerSet<Callback<(message: NdefMessage, tag: HybridNfcTagSpec?) -> Unit>>()
  private var launchEvent: PlatformNdefEvent? = null
  private var launchTag: HybridNfcTag? = null
  private var pendingEvent: PlatformNdefEvent? = null
  // The tags handed to the current runtime, whose connections close() releases.
  private val deliveredTags = ArrayDeque<HybridNfcTag>()
  // Read by the tags' owner check on the NFC thread; close() advances it.
  @Volatile
  private var runtimeEpoch = 0L

  /**
   * Takes the launch intent of a new Activity, or `null` when Android replayed an old one. Any other
   * intent than a tag's also replaces the launch event, which belonged to an earlier Activity.
   * Called before JavaScript starts, so it only keeps the Android objects.
   */
  fun handleLaunchIntent(intent: Intent?) {
    launchEvent = PlatformNdefEvent.fromIntent(intent)
    launchTag = null
  }

  fun handleNewIntent(intent: Intent) {
    val event = PlatformNdefEvent.fromIntent(intent) ?: return
    if (event.message == null) return
    if (listeners.isEmpty) {
      pendingEvent = event
      return
    }
    val tag = deliverTag(event.tag)
    for (listener in listeners.snapshot) listener.callAndForget(event.message.toNitro(), tag)
  }

  fun getLaunchMessage(): NdefMessage? {
    return launchEvent?.message?.toNitro()
  }

  fun getLaunchTag(): HybridNfcTag? {
    val cached = launchTag
    if (cached != null) return cached
    val tag = launchEvent?.tag ?: return null
    val hybridTag = deliverTag(tag)
    launchTag = hybridTag
    return hybridTag
  }

  fun clearLaunch() {
    launchEvent = null
    launchTag = null
  }

  /** Adds a listener and hands it the newest event that arrived while there was none. */
  fun addListener(listener: Callback<(message: NdefMessage, tag: HybridNfcTagSpec?) -> Unit>): ListenerSubscription {
    val subscription = listeners.add(listener)
    val pending = pendingEvent
    pendingEvent = null
    if (pending?.message != null) listener.callAndForget(pending.message.toNitro(), deliverTag(pending.tag))
    return subscription
  }

  /** Wraps [tag] for the current runtime. Its I/O rejects once that runtime closes. */
  private fun deliverTag(tag: Tag): HybridNfcTag {
    RuntimeResources.register(this)
    val epoch = runtimeEpoch
    val hybridTag = HybridNfcTag(tag) { runtimeEpoch == epoch }
    deliveredTags.addLast(hybridTag)
    while (deliveredTags.size > MAX_DELIVERED_TAGS) deliveredTags.removeFirst()
    return hybridTag
  }

  /**
   * Ends the tags of the closing runtime: queued I/O rejects and connections are released, so a tag
   * left in the field can be discovered again. The launch event stays for the next runtime, which
   * gets a new tag object for it.
   */
  override fun close() {
    runtimeEpoch++
    launchTag = null
    for (tag in deliveredTags) tag.releaseConnection()
    deliveredTags.clear()
  }
}
