import type { Nfc } from '../specs/Nfc.nitro'
import type { Ndef } from '../specs/Ndef.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'
import type { NfcPollingTechnology } from './NfcPollingTechnology'

/**
 * Configures an {@linkcode NfcReaderSession} created by {@linkcode Nfc.createReaderSession}.
 *
 * On Android these values become the flags and extras of `NfcAdapter.enableReaderMode`.
 * They are fixed for the session's lifetime: to change them, stop the session and create a new one.
 */
export interface NfcReaderSessionOptions {
  /**
   * The radio technologies to poll for. Must not be empty.
   */
  technologies: NfcPollingTechnology[]
  /**
   * Skips the NDEF check the platform runs on discovery (Android `FLAG_READER_SKIP_NDEF_CHECK`).
   * Discovery is faster, but Android then never detects NDEF: tags do not report the `Ndef` or
   * `NdefFormatable` technologies, so `NfcTag.getNdef()` returns `undefined` and
   * {@linkcode Ndef.cachedMessage} is unavailable. Use it for ISO-DEP, MIFARE and raw transceive work.
   * Ignored on iOS.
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
}
