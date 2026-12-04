import type { MifareClassic } from '../specs/MifareClassic.nitro'

/**
 * Which sector key authenticates a MIFARE Classic sector.
 *
 * @see {@linkcode MifareClassic.authenticateSector}
 */
export enum MifareClassicKeyType {
  /** Key A. */
  A,
  /** Key B. */
  B,
}
