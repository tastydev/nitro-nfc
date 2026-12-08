import type { NfcTag } from '../specs/NfcTag.nitro'

/**
 * A technology an {@linkcode NfcTag} offers. Each one has a matching handle getter on
 * {@linkcode NfcTag}, such as {@linkcode NfcTag.getIsoDep} for {@linkcode NfcTechnology.IsoDep}.
 *
 * @see {@linkcode NfcTag.technologies}
 */
export enum NfcTechnology {
  /** NFC Forum NDEF formatted data. */
  Ndef,
  /** A tag that can be formatted to hold NDEF data. Android only. */
  NdefFormatable,
  /** ISO 14443-4 (ISO-DEP), used by smart cards such as payment cards and eIDs. */
  IsoDep,
  /** ISO 14443-3A. */
  NfcA,
  /** ISO 14443-3B. Android only. */
  NfcB,
  /** JIS 6319-4 (FeliCa). */
  NfcF,
  /** ISO 15693 (vicinity cards). */
  NfcV,
  /** MIFARE Classic. Android only, and only on devices with an NXP controller. */
  MifareClassic,
  /** MIFARE Ultralight and NTAG. */
  MifareUltralight,
  /** Thinfilm NFC Barcode. Android only. */
  NfcBarcode,
}
