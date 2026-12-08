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
 */
internal fun PlatformNdefEvent.Companion.fromIntent(intent: Intent?): PlatformNdefEvent? {
  if (intent == null || intent.action !in nfcActions) return null
  val tag = IntentCompat.getParcelableExtra(intent, NfcAdapter.EXTRA_TAG, Tag::class.java)
  val messages = IntentCompat.getParcelableArrayExtra(intent, NfcAdapter.EXTRA_NDEF_MESSAGES, AndroidNdefMessage::class.java)
  val message = messages?.firstOrNull() as? AndroidNdefMessage ?: tag?.let { Ndef.get(it)?.cachedNdefMessage }
  if (tag == null && message == null) return null
  return PlatformNdefEvent(message, tag)
}
