import { defaultNfcReaderSessionOptions, NfcPollingTechnology, type NfcReaderSessionOptions } from 'nitro-nfc'
import { Platform } from 'nitro-ui-core'

export const isIOS = Platform.OS === 'ios'

/** What the Reader options sheet edits. */
export interface ReaderSettings {
  technologies: NfcPollingTechnology[]
  skipNdefCheck: boolean
  /** Android only. */
  playPlatformSounds: boolean
  /** iOS only. */
  ndefOnly: boolean
  /** Android only. `undefined` keeps the platform default. */
  presenceCheckDelayMs: number | undefined
  /** Applied by the IsoDep tool. No effect on iOS. `undefined` keeps the platform default. */
  isoDepTimeoutMs: number | undefined
  /** iOS only. */
  alertMessage: string
}

export const POLLING_TECHNOLOGIES: {
  technology: NfcPollingTechnology
  name: string
  letter: string
  standard: string
}[] = [
  { technology: NfcPollingTechnology.NfcA, name: 'NFC-A', letter: 'A', standard: 'ISO 14443-3A · NTAG, MIFARE' },
  { technology: NfcPollingTechnology.NfcB, name: 'NFC-B', letter: 'B', standard: 'ISO 14443-3B · ID cards' },
  { technology: NfcPollingTechnology.NfcF, name: 'NFC-F', letter: 'F', standard: 'FeliCa · JIS X 6319-4' },
  { technology: NfcPollingTechnology.NfcV, name: 'NFC-V', letter: 'V', standard: 'ISO 15693 · vicinity' },
]

export const PRESENCE_DELAY_PRESETS: (number | undefined)[] = [undefined, 1000, 5000]
export const ISODEP_TIMEOUT_PRESETS: (number | undefined)[] = [undefined, 5000]

export const defaultReaderSettings: ReaderSettings = {
  technologies: defaultNfcReaderSessionOptions.technologies,
  // On iOS the NDEF actions scan their own tag, so read NDEF on discovery there by default. On Android, skipping
  // it makes discovery faster for ISO-DEP, MIFARE and raw transceive work.
  skipNdefCheck: !isIOS,
  playPlatformSounds: true,
  ndefOnly: false,
  presenceCheckDelayMs: 1000,
  isoDepTimeoutMs: 5000,
  alertMessage: 'Hold an NFC tag near the top of your iPhone.',
}

export function toSessionOptions(settings: ReaderSettings): NfcReaderSessionOptions {
  return {
    technologies: settings.technologies,
    skipNdefCheck: settings.skipNdefCheck,
    playPlatformSounds: settings.playPlatformSounds,
    presenceCheckDelayMs: settings.presenceCheckDelayMs,
    alertMessage: settings.alertMessage === '' ? undefined : settings.alertMessage,
    ndefOnly: settings.ndefOnly,
  }
}

/** Short labels for the settings that apply on this platform, such as `A·B·F·V`, `skip NDEF` and `1000 ms`. */
export function summarizeSettings(settings: ReaderSettings): string[] {
  const letters = POLLING_TECHNOLOGIES.filter(({ technology }) => settings.technologies.includes(technology)).map(
    ({ letter }) => letter,
  )
  const labels = [letters.join('·')]
  if (isIOS && settings.ndefOnly) {
    labels.push('NDEF only')
  } else if (settings.skipNdefCheck) {
    labels.push('skip NDEF')
  }
  if (!isIOS && !settings.playPlatformSounds) labels.push('silent')
  if (!isIOS && settings.presenceCheckDelayMs !== undefined) labels.push(`${settings.presenceCheckDelayMs} ms`)
  return labels
}

/** Why a tag that was read with the NDEF check offers no Ndef handle. */
export const NO_NDEF_ON_TAG = 'This tag reports no NDEF. It may need formatting first.'

/** Why a tag the reader discovered with `settings` offers no Ndef handle. */
export function explainMissingNdef(settings: ReaderSettings): string {
  if (settings.skipNdefCheck && !(isIOS && settings.ndefOnly)) {
    return 'Skip NDEF check is on, so the reader did not look for NDEF. Turn it off in Reader options and scan again.'
  }
  return NO_NDEF_ON_TAG
}
