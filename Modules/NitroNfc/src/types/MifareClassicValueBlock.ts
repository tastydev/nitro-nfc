import type { MifareClassicCodec } from '../specs/MifareClassicCodec.nitro'

/**
 * The content of a MIFARE Classic value block: a signed 32-bit value plus an address byte,
 * stored redundantly with inverted copies.
 *
 * @see {@linkcode MifareClassicCodec.decodeValueBlock}
 */
export interface MifareClassicValueBlock {
  /** The signed 32-bit value. */
  value: number
  /** The address byte, 0–255, often the block number for backup handling. */
  address: number
}
