import type { NfcBarcode } from '../specs/NfcBarcode.nitro'

/**
 * The kind of NFC Barcode tag.
 *
 * @see {@linkcode NfcBarcode.type}
 */
export enum NfcBarcodeType {
  /** A Thinfilm (formerly Kovio) NFC Barcode. */
  Kovio,
  /** A barcode type the platform does not know. */
  Unknown,
}
