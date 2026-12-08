import type { NdefRecord } from './NdefRecord'

/**
 * The Type Name Format (TNF) of an {@linkcode NdefRecord}: how to interpret
 * {@linkcode NdefRecord.type}. Values match the 3-bit TNF field of the NFC Forum NDEF spec.
 */
export enum NdefTypeNameFormat {
  /** No type, id or payload. */
  Empty = 0,
  /** An NFC Forum well-known type, such as `T` (text) or `U` (URI). */
  WellKnown = 1,
  /** A MIME media type, such as `text/plain`. */
  MimeMedia = 2,
  /** An absolute URI as the type. */
  AbsoluteUri = 3,
  /** An NFC Forum external type, such as `android.com:pkg`. */
  External = 4,
  /** An unknown type; the type field is empty. */
  Unknown = 5,
  /** A middle or last chunk of a chunked record. Decoders reassemble chunks, so this is rare. */
  Unchanged = 6,
}
