import { Android, iOS, type HybridObject } from 'nitro-core'
import type { MifareClassicSectorTrailer } from '../types/MifareClassicSectorTrailer'
import type { MifareClassicValueBlock } from '../types/MifareClassicValueBlock'
import type { MifareClassic } from './MifareClassic.nitro'

export * from '#nitro/MifareClassicCodec'

/**
 * Builds and reads MIFARE Classic value blocks and sector trailers, the 16-byte block formats
 * {@linkcode MifareClassic.readBlock} returns and {@linkcode MifareClassic.writeBlock} takes.
 * Shared C++; all methods are synchronous and do no I/O.
 */
@iOS({ language: 'c++', implementation: { className: 'HybridMifareClassicCodec', include: '"HybridMifareClassicCodec.hpp"' } })
@Android({ language: 'c++', implementation: { className: 'HybridMifareClassicCodec', include: '"HybridMifareClassicCodec.hpp"' } })
export declare class MifareClassicCodec extends HybridObject {
  /** Encodes a signed 32-bit value and an address byte as a 16-byte value block. */
  static encodeValueBlock(value: number, address: number): ArrayBuffer
  /** Decodes a 16-byte value block, or returns `undefined` when its redundant copies disagree. */
  static decodeValueBlock(block: ArrayBuffer): MifareClassicValueBlock | undefined
  /**
   * Encodes a 16-byte sector trailer. Throws when an access condition is outside 0–7 or a key is not
   * 6 bytes. Also throws for trailer conditions that lock the access bits forever (anything other
   * than 1, 3 or 5) unless `allowPermanentLock` is `true`.
   */
  static encodeSectorTrailer(trailer: MifareClassicSectorTrailer, allowPermanentLock: boolean): ArrayBuffer
  /** Decodes a 16-byte sector trailer, or returns `undefined` when its access bits are inconsistent. */
  static decodeSectorTrailer(block: ArrayBuffer): MifareClassicSectorTrailer | undefined
}
