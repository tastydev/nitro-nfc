import type { NdefCodec } from '../specs/NdefCodec.nitro'
import type { NdefMessage } from './NdefMessage'
import type { NdefTypeNameFormat } from './NdefTypeNameFormat'

/**
 * One raw NDEF record. Build records with the {@linkcode NdefCodec} factories, such as
 * {@linkcode NdefCodec.createTextRecord}, and read them with its parsers, such as
 * {@linkcode NdefCodec.parseTextRecord}.
 *
 * @see {@linkcode NdefMessage.records}
 */
export interface NdefRecord {
  /** How to interpret {@linkcode NdefRecord.type}. */
  tnf: NdefTypeNameFormat
  /**
   * The record type, such as `T`, `U`, `text/plain` or `android.com:pkg`. It is decoded as
   * ISO-8859-1, so every byte round-trips losslessly. Empty for empty and unknown records.
   */
  type: string
  /** The optional record id. Empty when the record has none. */
  id: ArrayBuffer
  /** The record payload. */
  payload: ArrayBuffer
}
