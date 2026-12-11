import { Android, iOS, type HybridObject } from 'nitro-core'
import type { NdefMessage } from '../types/NdefMessage'
import type { NdefRecord } from '../types/NdefRecord'
import type { NdefSmartPoster } from '../types/NdefSmartPoster'
import type { NdefTextRecord } from '../types/NdefTextRecord'

export * from '#nitro/NdefCodec'

/**
 * Builds, parses, encodes and decodes NFC Forum NDEF data. Shared C++ on both platforms, so
 * results are byte-identical. All methods are synchronous and do no I/O.
 *
 * @see {@linkcode NdefRecord}
 */
@iOS({ language: 'c++', implementation: { className: 'HybridNdefCodec', include: '"HybridNdefCodec.hpp"' } })
@Android({ language: 'c++', implementation: { className: 'HybridNdefCodec', include: '"HybridNdefCodec.hpp"' } })
export declare class NdefCodec extends HybridObject {
  /** Creates an empty record. Writing a message with only this record erases a tag. */
  static createEmptyRecord(): NdefRecord
  /** Creates a well-known text record (`T`), UTF-8 encoded. */
  static createTextRecord(text: string, languageCode: string): NdefRecord
  /** Creates a well-known URI record (`U`), abbreviating the longest NFC Forum prefix. */
  static createUriRecord(uri: string): NdefRecord
  /** Creates a MIME media record. */
  static createMimeRecord(mimeType: string, data: ArrayBuffer): NdefRecord
  /** Creates an NFC Forum external type record with the type `domain:type`, lowercased. */
  static createExternalRecord(domain: string, type: string, data: ArrayBuffer): NdefRecord
  /** Creates an absolute URI record, whose type is the URI and whose payload is empty. */
  static createAbsoluteUriRecord(uri: string): NdefRecord
  /** Creates an Android Application Record (`android.com:pkg`) that opens or installs an app. */
  static createAndroidApplicationRecord(packageName: string): NdefRecord
  /** Creates a Smart Poster record (`Sp`) wrapping a URI with titles and hints. */
  static createSmartPosterRecord(poster: NdefSmartPoster): NdefRecord
  /** Decodes a text record, or returns `undefined` when the record is not a valid text record. */
  static parseTextRecord(record: NdefRecord): NdefTextRecord | undefined
  /**
   * Decodes a URI record (`U`) or absolute URI record, or returns `undefined` for other records.
   */
  static parseUriRecord(record: NdefRecord): string | undefined
  /** Decodes a Smart Poster record, or returns `undefined` when it is not a valid Smart Poster. */
  static parseSmartPosterRecord(record: NdefRecord): NdefSmartPoster | undefined
  /** Encodes a message into NDEF bytes. Throws when the message has no records. */
  static encodeMessage(message: NdefMessage): ArrayBuffer
  /**
   * Decodes NDEF bytes, reassembling chunked records. Throws on malformed input, on bytes after the
   * record with the ME flag, and on records that {@linkcode NdefCodec.encodeMessage} would reject,
   * as Android does.
   */
  static decodeMessage(bytes: ArrayBuffer): NdefMessage
}
