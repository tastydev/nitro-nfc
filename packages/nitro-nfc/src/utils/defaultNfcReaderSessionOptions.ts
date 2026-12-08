import { NfcPollingTechnology } from '../types/NfcPollingTechnology'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'

/**
 * A preset of {@linkcode NfcReaderSessionOptions} that polls ISO 14443 A/B, FeliCa and ISO 15693,
 * reads NDEF on discovery and plays the system sound. Spread it to override single fields:
 * `{ ...defaultNfcReaderSessionOptions, skipNdefCheck: true }`.
 */
export const defaultNfcReaderSessionOptions: NfcReaderSessionOptions = {
  technologies: [
    NfcPollingTechnology.NfcA,
    NfcPollingTechnology.NfcB,
    NfcPollingTechnology.NfcF,
    NfcPollingTechnology.NfcV,
  ],
  skipNdefCheck: false,
  playPlatformSounds: true,
}
