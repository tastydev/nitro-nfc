import { Android, iOS } from 'nitro-core'
import type { NdefMessage } from '../types/NdefMessage'
import type { NfcTagTechnology } from './NfcTagTechnology.nitro'

export * from '#nitro/NdefFormatable'

/**
 * A tag that can be formatted to hold NDEF data (Android `NdefFormatable`). Android only.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNdefFormatable' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNdefFormatable' } })
export declare class NdefFormatable extends NfcTagTechnology {
  /**
   * Formats the tag for NDEF and writes the first message.
   */
  format(message: NdefMessage): Promise<void>
  /**
   * Formats the tag for NDEF, writes the first message and makes the tag permanently read-only.
   */
  formatReadOnly(message: NdefMessage): Promise<void>
}
