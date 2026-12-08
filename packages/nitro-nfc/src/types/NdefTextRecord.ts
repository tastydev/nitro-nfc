import type { NdefCodec } from '../specs/NdefCodec.nitro'

/**
 * The decoded content of an NFC Forum text record (well-known type `T`).
 *
 * @see {@linkcode NdefCodec.parseTextRecord}
 */
export interface NdefTextRecord {
  /** The text. */
  text: string
  /** The IANA language code, such as `en` or `de-CH`. */
  languageCode: string
}
