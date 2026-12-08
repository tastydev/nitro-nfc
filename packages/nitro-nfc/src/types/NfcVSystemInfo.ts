import type { NfcV } from '../specs/NfcV.nitro'

/**
 * The decoded response of the ISO 15693 Get System Information command.
 * Each field is `undefined` when the tag's info flags say it is absent.
 *
 * @see {@linkcode NfcV.getSystemInfo}
 */
export interface NfcVSystemInfo {
  /** The Data Storage Format Identifier. */
  dsfId?: number
  /** The Application Family Identifier. */
  afi?: number
  /** The size of one block in bytes. */
  blockSize?: number
  /** The number of blocks. */
  blockCount?: number
  /** The IC reference byte. */
  icReference?: number
}
