import type { MifareUltralight } from '../specs/MifareUltralight.nitro'

/**
 * The decoded GET_VERSION (0x60) response of an NTAG or Ultralight EV1 tag.
 *
 * @see {@linkcode MifareUltralight.getVersion}
 */
export interface MifareUltralightVersion {
  /** The vendor id; `0x04` is NXP. */
  vendorId: number
  /** The product type; `0x03` is Ultralight, `0x04` is NTAG. */
  productType: number
  /** The product subtype. */
  productSubtype: number
  /** The major product version. */
  majorVersion: number
  /** The minor product version. */
  minorVersion: number
  /** The storage size byte, such as `0x0F` (NTAG213), `0x11` (NTAG215) or `0x13` (NTAG216). */
  storageSize: number
  /** The protocol type; `0x03` is ISO 14443-3. */
  protocolType: number
}
