import type { Ndef } from '../specs/Ndef.nitro'

/**
 * The tag platform that stores NDEF data.
 *
 * @see {@linkcode Ndef.type}
 */
export enum NdefTagType {
  /** NFC Forum Type 1 (Topaz). */
  NfcForumType1,
  /** NFC Forum Type 2 (MIFARE Ultralight, NTAG). */
  NfcForumType2,
  /** NFC Forum Type 3 (FeliCa). */
  NfcForumType3,
  /** NFC Forum Type 4 (ISO-DEP, such as DESFire). */
  NfcForumType4,
  /** NFC Forum Type 5 (ISO 15693, such as ICODE SLI). */
  NfcForumType5,
  /** NXP MIFARE Classic with NDEF data. */
  MifareClassic,
  /** A type the platform did not report or this module does not know. */
  Unknown,
}
