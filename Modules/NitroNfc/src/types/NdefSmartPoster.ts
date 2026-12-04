import type { NdefCodec } from '../specs/NdefCodec.nitro'
import type { NdefSmartPosterAction } from './NdefSmartPosterAction'
import type { NdefTextRecord } from './NdefTextRecord'

/**
 * The decoded content of an NFC Forum Smart Poster record (well-known type `Sp`): a URI
 * with optional titles and hints.
 *
 * @see {@linkcode NdefCodec.createSmartPosterRecord}
 * @see {@linkcode NdefCodec.parseSmartPosterRecord}
 */
export interface NdefSmartPoster {
  /** The poster's URI. */
  uri: string
  /** Titles, typically one per language. */
  titles: NdefTextRecord[]
  /** The recommended action. `undefined` when the poster has no action record. */
  action?: NdefSmartPosterAction
  /** The size in bytes of the referenced content. `undefined` when the poster has no size record. */
  size?: number
  /** The MIME type of the referenced content. `undefined` when the poster has no type record. */
  mimeType?: string
}
