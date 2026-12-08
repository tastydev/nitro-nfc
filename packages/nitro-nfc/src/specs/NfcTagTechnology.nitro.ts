import { Android, iOS, type HybridObject } from 'nitro-core'
import type { NfcTechnology } from '../types/NfcTechnology'
import type { NfcTag } from './NfcTag.nitro'

export * from '#nitro/NfcTagTechnology'
export * from '#nitro/NfcTransceiver'

/**
 * A handle to one technology of an {@linkcode NfcTag}. The platform connects to one technology of
 * a tag at a time, so {@linkcode NfcTagTechnology.connect} closes any other connected handle of
 * the same tag first.
 */
@iOS({ language: 'swift', allowMultipleImplementations: true, allowInheritance: true })
@Android({ language: 'kotlin', allowMultipleImplementations: true, allowInheritance: true })
export declare class NfcTagTechnology extends HybridObject {
  /**
   * Which technology this handle accesses.
   */
  readonly technology: NfcTechnology
  /**
   * Whether this handle is connected, as tracked by the handle. Reading it does no radio I/O.
   */
  readonly isConnected: boolean
  /**
   * Connects to the tag with this technology. Rejects with `tag-lost` when the tag left the field.
   */
  connect(): Promise<void>
  /**
   * Closes the connection. Resolves when already closed.
   */
  close(): Promise<void>
}

/**
 * A technology handle that exchanges raw frames with the tag.
 */
@iOS({ language: 'swift', allowMultipleImplementations: true, allowInheritance: true })
@Android({ language: 'kotlin', allowMultipleImplementations: true, allowInheritance: true })
export declare class NfcTransceiver extends NfcTagTechnology {
  /**
   * The largest frame, in bytes, {@linkcode NfcTransceiver.transceive} accepts.
   */
  readonly maxTransceiveLength: number
  /**
   * Sends one raw frame and returns the tag's response. The platform adds CRCs.
   */
  transceive(data: ArrayBuffer): Promise<ArrayBuffer>
  /**
   * Sends several raw frames in order on the native I/O thread, without returning to JavaScript
   * between them. Stops and rejects at the first failure.
   */
  transceiveMany(commands: ArrayBuffer[]): Promise<ArrayBuffer[]>
}
