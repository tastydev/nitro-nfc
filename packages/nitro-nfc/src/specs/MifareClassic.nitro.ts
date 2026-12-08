import { Android, iOS } from 'nitro-core'
import type { MifareClassicKeyType } from '../types/MifareClassicKeyType'
import type { MifareClassicType } from '../types/MifareClassicType'
import type { MifareClassicCodec } from './MifareClassicCodec.nitro'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/MifareClassic'

/**
 * MIFARE Classic access (Android `MifareClassic`). Android only, and only on devices with an NXP
 * controller; see `Nfc.isMifareClassicSupported`. Use {@linkcode MifareClassicCodec} to build and
 * read value blocks and sector trailers.
 *
 * The layout math is synchronous and does no I/O.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridMifareClassic' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridMifareClassic' } })
export declare class MifareClassic extends NfcTransceiver {
  /** The card variant. */
  readonly type: MifareClassicType
  /** The memory size in bytes. */
  readonly size: number
  /** The number of sectors. */
  readonly sectorCount: number
  /** The number of blocks. */
  readonly blockCount: number
  /**
   * The transceive timeout in milliseconds set with {@linkcode MifareClassic.setTimeout}, or the
   * platform default. Reading it does no I/O.
   */
  readonly timeout: number
  /** Returns the number of blocks in a sector: 4, or 16 for sectors 32–39 of 4K cards. */
  getBlockCountInSector(sector: number): number
  /** Returns the first block of a sector. */
  sectorToBlock(sector: number): number
  /** Returns the sector a block belongs to. */
  blockToSector(block: number): number
  /**
   * Authenticates a sector with a 6-byte key. Resolves `false` when the key was wrong.
   */
  authenticateSector(sector: number, key: ArrayBuffer, keyType: MifareClassicKeyType): Promise<boolean>
  /** Reads one 16-byte block of an authenticated sector. */
  readBlock(block: number): Promise<ArrayBuffer>
  /** Writes one 16-byte block of an authenticated sector. */
  writeBlock(block: number, data: ArrayBuffer): Promise<void>
  /** Increments a value block into the transfer buffer. Follow with {@linkcode MifareClassic.transfer}. */
  increment(block: number, value: number): Promise<void>
  /** Decrements a value block into the transfer buffer. Follow with {@linkcode MifareClassic.transfer}. */
  decrement(block: number, value: number): Promise<void>
  /** Writes the transfer buffer to a block. */
  transfer(block: number): Promise<void>
  /** Copies a value block into the transfer buffer. */
  restore(block: number): Promise<void>
  /**
   * Authenticates a sector and reads all its blocks in one native call. Returns the concatenated
   * blocks. Rejects with `authentication-failed` when the key was wrong.
   */
  readSector(sector: number, key: ArrayBuffer, keyType: MifareClassicKeyType): Promise<ArrayBuffer>
  /**
   * Sets the transceive timeout in milliseconds. The value is kept and re-applied on every
   * {@linkcode MifareClassic.connect}.
   */
  setTimeout(timeoutMs: number): Promise<void>
}
