import type { NfcV } from '../specs/NfcV.nitro'
import type { NfcVRequestFlag } from './NfcVRequestFlag'

/**
 * An ISO 15693 request, sent with {@linkcode NfcV.sendRequest}. The structured shape maps
 * one-to-one to iOS `NFCISO15693Tag.sendRequest`; Android builds the raw frame.
 */
export interface NfcVRequest {
  /**
   * The request flags, combined from {@linkcode NfcVRequestFlag} values. With
   * {@linkcode NfcVRequestFlag.Address} set, the native side inserts the tag UID.
   */
  flags: number
  /** The command code, such as `0x20` (read single block) or `0x2B` (get system info). */
  command: number
  /** The command parameters after the UID. Empty when the command has none. */
  data: ArrayBuffer
}
