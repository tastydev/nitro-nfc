import { Android, iOS } from 'nitro-core'
import type { NdefMessage } from '../types/NdefMessage'
import type { NdefTagType } from '../types/NdefTagType'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'
import type { NfcTagTechnology } from './NfcTagTechnology.nitro'

export * from '#nitro/Ndef'

/**
 * NDEF access to a tag (Android `Ndef`, iOS `NFCNDEFTag`).
 *
 * The synchronous properties come from tag discovery and do no radio I/O.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNdef' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNdef' } })
export declare class Ndef extends NfcTagTechnology {
  /** The tag platform that stores the NDEF data. */
  readonly type: NdefTagType
  /** The maximum NDEF message size in bytes. */
  readonly maxSize: number
  /** Whether the tag accepts NDEF writes. */
  readonly isWritable: boolean
  /** Whether {@linkcode Ndef.makeReadOnly} is supported for this tag. Cached after the first read. */
  readonly canMakeReadOnly: boolean
  /**
   * The NDEF message read during discovery, without new radio I/O. `undefined` when the tag was
   * empty. A session with {@linkcode NfcReaderSessionOptions.skipNdefCheck} discovers no `Ndef` handle
   * at all.
   */
  readonly cachedMessage?: NdefMessage
  /**
   * Reads the current NDEF message from the tag. Resolves `undefined` for an empty tag.
   */
  readMessage(): Promise<NdefMessage | undefined>
  /**
   * Writes an NDEF message. Rejects with `not-writable` or `message-too-large` before any I/O
   * when the tag cannot hold it.
   */
  writeMessage(message: NdefMessage): Promise<void>
  /**
   * Makes the tag permanently read-only. This cannot be undone. Resolves `false` when the tag
   * refused.
   */
  makeReadOnly(): Promise<boolean>
}
