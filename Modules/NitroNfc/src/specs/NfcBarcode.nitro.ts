import { Android, iOS } from 'nitro-core'
import type { NfcBarcodeType } from '../types/NfcBarcodeType'
import type { NfcTagTechnology } from './NfcTagTechnology.nitro'

export * from '#nitro/NfcBarcode'

/**
 * NFC Barcode access (Android `NfcBarcode`). The barcode comes from discovery, so reading it does
 * no I/O. Android only.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcBarcode' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcBarcode' } })
export declare class NfcBarcode extends NfcTagTechnology {
  /** The barcode kind. */
  readonly type: NfcBarcodeType
  /** The barcode bytes. */
  readonly barcode: ArrayBuffer
}
