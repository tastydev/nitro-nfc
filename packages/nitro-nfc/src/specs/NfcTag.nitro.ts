import { Android, iOS, type HybridObject } from 'nitro-core'
import type { NfcTechnology } from '../types/NfcTechnology'
import type { IsoDep } from './IsoDep.nitro'
import type { MifareClassic } from './MifareClassic.nitro'
import type { MifareUltralight } from './MifareUltralight.nitro'
import type { Ndef } from './Ndef.nitro'
import type { NdefFormatable } from './NdefFormatable.nitro'
import type { NfcA } from './NfcA.nitro'
import type { NfcB } from './NfcB.nitro'
import type { NfcBarcode } from './NfcBarcode.nitro'
import type { NfcF } from './NfcF.nitro'
import type { NfcReaderSession } from './NfcReaderSession.nitro'
import type { NfcTagTechnology } from './NfcTagTechnology.nitro'
import type { NfcV } from './NfcV.nitro'

export * from '#nitro/NfcTag'

/**
 * A discovered NFC tag, delivered by {@linkcode NfcReaderSession.addOnTagDiscoveredListener}.
 *
 * Its handle getters return one cached handle per technology, or `undefined` when the tag does
 * not offer it. Handles do no I/O until {@linkcode NfcTagTechnology.connect}.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcTag' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcTag' } })
export declare class NfcTag extends HybridObject {
  /**
   * The tag identifier (UID, or IDm for FeliCa). Use `new Uint8Array(tag.id).toHex()` for hex.
   * ISO 15693 UIDs are least significant byte first on both platforms, as they go over the air.
   * Empty for tags from an iOS `ndefOnly` session.
   */
  readonly id: ArrayBuffer
  /**
   * The technologies this tag offers.
   */
  readonly technologies: NfcTechnology[]
  /** Returns the {@linkcode Ndef} handle, or `undefined`. */
  getNdef(): Ndef | undefined
  /** Returns the {@linkcode NdefFormatable} handle, or `undefined`. Always `undefined` on iOS. */
  getNdefFormatable(): NdefFormatable | undefined
  /** Returns the {@linkcode IsoDep} handle, or `undefined`. */
  getIsoDep(): IsoDep | undefined
  /** Returns the {@linkcode NfcA} handle, or `undefined`. */
  getNfcA(): NfcA | undefined
  /** Returns the {@linkcode NfcB} handle, or `undefined`. Always `undefined` on iOS. */
  getNfcB(): NfcB | undefined
  /** Returns the {@linkcode NfcF} handle, or `undefined`. */
  getNfcF(): NfcF | undefined
  /** Returns the {@linkcode NfcV} handle, or `undefined`. */
  getNfcV(): NfcV | undefined
  /** Returns the {@linkcode MifareClassic} handle, or `undefined`. Always `undefined` on iOS. */
  getMifareClassic(): MifareClassic | undefined
  /** Returns the {@linkcode MifareUltralight} handle, or `undefined`. */
  getMifareUltralight(): MifareUltralight | undefined
  /** Returns the {@linkcode NfcBarcode} handle, or `undefined`. Always `undefined` on iOS. */
  getNfcBarcode(): NfcBarcode | undefined
  /**
   * Stops reporting this tag while it stays in range, and calls `onRemoved` once it has been out of
   * range for `debounceMs`. The controller drops to low-power polling meanwhile, and further I/O on
   * this tag rejects. Returns `false` when the platform refused, and always on iOS.
   *
   * Android ignores one tag at a time. Calling this on another tag replaces the earlier call: its
   * `onRemoved` never runs, and its tag can be reported again while it stays in range.
   */
  ignoreUntilRemoved(debounceMs: number, onRemoved: () => void): boolean
}
