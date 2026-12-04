import type { MifareClassicSectorTrailer } from './MifareClassicSectorTrailer'

/**
 * The access conditions of one MIFARE Classic sector. Each value is the 3-bit
 * `C1 << 2 | C2 << 1 | C3` from the NXP datasheet, 0–7.
 *
 * For a trailer, only 1 (`001`, the transport configuration), 3 (`011`) and 5 (`101`) keep the
 * access bits writable. Every other trailer value locks the sector's access conditions forever.
 *
 * @see {@linkcode MifareClassicSectorTrailer.access}
 */
export interface MifareClassicAccessConditions {
  /** Data block 0 (blocks 0–4 in the 16-block sectors of 4K cards). */
  block0: number
  /** Data block 1 (blocks 5–9 in 16-block sectors). */
  block1: number
  /** Data block 2 (blocks 10–14 in 16-block sectors). */
  block2: number
  /** The sector trailer. */
  trailer: number
}
