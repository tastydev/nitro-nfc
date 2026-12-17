import type { Nfc } from '../specs/Nfc.nitro'
import type { Ndef } from '../specs/Ndef.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'
import type { NfcTag } from '../specs/NfcTag.nitro'
import type { NfcTechnology } from './NfcTechnology'
import type { NfcPollingTechnology } from './NfcPollingTechnology'

/**
 * Configures an {@linkcode NfcReaderSession} created by {@linkcode Nfc.createReaderSession}.
 *
 * On Android these values become the flags and extras of `NfcAdapter.enableReaderMode`. On iOS they
 * configure an `NFCTagReaderSession`, or an `NFCNDEFReaderSession` with
 * {@linkcode NfcReaderSessionOptions.ndefOnly}. They are fixed for the session's lifetime: to change
 * them, stop the session and create a new one.
 */
export interface NfcReaderSessionOptions {
  /**
   * The radio technologies to poll for. Must not be empty.
   *
   * On iOS, `NfcF` is polled only when the app's Info.plist lists FeliCa system codes under
   * `com.apple.developer.nfc.readersession.felica.systemcodes`; without them it is skipped.
   */
  technologies: NfcPollingTechnology[]
  /** Only deliver tags offering this technology. iOS resumes polling if a detection has no match. */
  requiredTechnology?: NfcTechnology
  /**
   * Skips the NDEF check the platform runs on discovery (Android `FLAG_READER_SKIP_NDEF_CHECK`).
   * Discovery is faster, but tags then report no NDEF: they do not offer the `Ndef` or
   * `NdefFormatable` technologies, so `NfcTag.getNdef()` returns `undefined` and
   * {@linkcode Ndef.cachedMessage} is unavailable. Use it for ISO-DEP, MIFARE and raw transceive work.
   * On iOS it skips the NDEF status query and read that run before each tag is delivered.
   */
  skipNdefCheck: boolean
  /**
   * Plays the system sound when a tag is discovered. `false` sets Android's
   * `FLAG_READER_NO_PLATFORM_SOUNDS`. Ignored on iOS, where the system sheet controls sound.
   */
  playPlatformSounds: boolean
  /**
   * How often, in milliseconds, Android checks that an idle tag is still present
   * (`EXTRA_READER_PRESENCE_CHECK_DELAY`). Raise it for long ISO-DEP sequences.
   * `undefined` keeps the platform default. Ignored on iOS.
   */
  presenceCheckDelayMs?: number
  /**
   * The text of the iOS scanning sheet. `undefined` uses a system default. Ignored on Android.
   */
  alertMessage?: string
  /**
   * Reads only NDEF, with an iOS `NFCNDEFReaderSession`. It reads and writes NDEF on every NFC Forum
   * tag type without the ISO 7816 application identifiers and FeliCa system codes an Info.plist must
   * list for other sessions. Its tags offer only {@linkcode NfcTag.getNdef}, and their
   * {@linkcode NfcTag.id} is empty because iOS does not reveal it. `skipNdefCheck` does not apply.
   * Ignored on Android.
   */
  ndefOnly?: boolean
}
