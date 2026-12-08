import type { MifareUltralight } from '../specs/MifareUltralight.nitro'

/**
 * The MIFARE Ultralight variant reported by the platform.
 *
 * @see {@linkcode MifareUltralight.type}
 */
export enum MifareUltralightType {
  /** MIFARE Ultralight, Ultralight EV1 and NTAG. */
  Ultralight,
  /** MIFARE Ultralight C. */
  UltralightC,
  /** The platform could not tell. */
  Unknown,
}
