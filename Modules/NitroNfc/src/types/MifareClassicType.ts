import type { MifareClassic } from '../specs/MifareClassic.nitro'

/**
 * The MIFARE Classic variant reported by the platform.
 *
 * @see {@linkcode MifareClassic.type}
 */
export enum MifareClassicType {
  /** MIFARE Classic. */
  Classic,
  /** MIFARE Plus. */
  Plus,
  /** MIFARE Pro. */
  Pro,
  /** The platform could not tell. */
  Unknown,
}
