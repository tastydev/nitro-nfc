package com.margelo.nitro.nitronfc

import android.nfc.Tag
import android.nfc.NdefMessage as AndroidNdefMessage

/**
 * A tag delivered by an NFC intent, kept as Android objects. They become Nitro objects only when
 * JavaScript asks, because the launch intent arrives before the native runtime has loaded.
 */
internal class PlatformNdefEvent(val message: AndroidNdefMessage?, val tag: Tag?) {
  companion object
}
