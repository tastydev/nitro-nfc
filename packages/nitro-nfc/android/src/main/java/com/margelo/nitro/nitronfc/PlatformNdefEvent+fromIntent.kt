package com.margelo.nitro.nitronfc

import android.content.Intent
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.tech.Ndef
import androidx.core.content.IntentCompat
import android.nfc.NdefMessage as AndroidNdefMessage

private val nfcActions = setOf(NfcAdapter.ACTION_NDEF_DISCOVERED, NfcAdapter.ACTION_TECH_DISCOVERED, NfcAdapter.ACTION_TAG_DISCOVERED)

/**
 * Reads the tag and first NDEF message of an NFC dispatch intent, or returns `null` for any other
 * intent. Without `EXTRA_NDEF_MESSAGES`, the message comes from the tag's cached NDEF data.
 *
 * The NFC service always sends `EXTRA_TAG`, so an intent without it came from another app and is
 * ignored. A tag can still be forged, so this only raises the bar: an activity that receives NFC
 * intents must be guarded by `android.permission.DISPATCH_NFC_MESSAGE` for the system to be the
 * only sender, and the message stays untrusted input on Android versions that don't enforce it.
 */
internal fun PlatformNdefEvent.Companion.fromIntent(intent: Intent?): PlatformNdefEvent? {
  if (intent == null || intent.action !in nfcActions) return null
  val tag = IntentCompat.getParcelableExtra(intent, NfcAdapter.EXTRA_TAG, Tag::class.java) ?: return null
  val messages = IntentCompat.getParcelableArrayExtra(intent, NfcAdapter.EXTRA_NDEF_MESSAGES, AndroidNdefMessage::class.java)
  val message = messages?.firstOrNull() as? AndroidNdefMessage ?: Ndef.get(tag)?.cachedNdefMessage
  return PlatformNdefEvent(message, tag)
}
