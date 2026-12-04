import type { NfcVRequest } from './NfcVRequest'

/**
 * ISO 15693 request flag bits, combined with `|` into {@linkcode NfcVRequest.flags}.
 * Values match the ISO 15693-3 request flags byte.
 */
export enum NfcVRequestFlag {
  /** Two subcarriers. */
  DualSubcarrier = 0x01,
  /** High data rate. Set it for almost every request. */
  HighDataRate = 0x02,
  /** Inventory request. */
  Inventory = 0x04,
  /** Protocol format extension. */
  ProtocolExtension = 0x08,
  /** Only the selected tag responds. */
  Select = 0x10,
  /** Addressed mode: the native side inserts the tag UID after the command code. */
  Address = 0x20,
  /** Option flag, whose meaning depends on the command. */
  Option = 0x40,
}
