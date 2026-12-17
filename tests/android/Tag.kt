package android.nfc

import android.app.Activity
import android.os.Bundle
import com.margelo.nitro.nitronfc.NfcTechnology

class Tag(val technology: NfcTechnology = NfcTechnology.NDEF)
class NfcAdapter {
  val isEnabled = true
  fun interface ReaderCallback { fun onTagDiscovered(tag: Tag) }
  fun enableReaderMode(activity: Activity, callback: ReaderCallback, flags: Int, extras: Bundle) {}
  fun disableReaderMode(activity: Activity) {}
}
