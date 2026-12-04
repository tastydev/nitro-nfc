import type { NfcReaderSessionOptions } from './NfcReaderSessionOptions'

/**
 * A radio technology the reader polls for, set in {@linkcode NfcReaderSessionOptions.technologies}.
 *
 * On Android each value maps to one `NfcAdapter.FLAG_READER_*` flag. On iOS `NfcA` and `NfcB`
 * map to `.iso14443`, `NfcV` to `.iso15693` and `NfcF` to `.iso18092`.
 */
export enum NfcPollingTechnology {
  /** ISO 14443-A. Android: `FLAG_READER_NFC_A`. */
  NfcA,
  /** ISO 14443-B. Android: `FLAG_READER_NFC_B`. */
  NfcB,
  /** FeliCa (JIS 6319-4). Android: `FLAG_READER_NFC_F`. */
  NfcF,
  /** ISO 15693. Android: `FLAG_READER_NFC_V`. */
  NfcV,
  /** Thinfilm NFC Barcode. Android: `FLAG_READER_NFC_BARCODE`. Ignored on iOS. */
  NfcBarcode,
}
