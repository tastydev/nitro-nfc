import type { Ndef } from '../specs/Ndef.nitro'
import type { NdefRecord } from './NdefRecord'

/**
 * An NDEF message: the ordered records stored on a tag.
 *
 * @see {@linkcode Ndef.readMessage}
 */
export interface NdefMessage {
  /** The records, in tag order. */
  records: NdefRecord[]
}
