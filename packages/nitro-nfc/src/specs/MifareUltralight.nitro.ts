import { Android, iOS } from 'nitro-core'
import type { MifareUltralightType } from '../types/MifareUltralightType'
import type { MifareUltralightVersion } from '../types/MifareUltralightVersion'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/MifareUltralight'

/**
 * MIFARE Ultralight and NTAG access (Android `MifareUltralight`, iOS `NFCMiFareTag` of the
 * Ultralight family). A page is 4 bytes.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridMifareUltralight' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridMifareUltralight' } })
export declare class MifareUltralight extends NfcTransceiver {
  /**
   * The tag variant. Always `Unknown` on iOS, which cannot tell Ultralight C apart; use
   * {@linkcode MifareUltralight.getVersion} there.
   */
  readonly type: MifareUltralightType
  /**
   * The transceive timeout in milliseconds set with {@linkcode MifareUltralight.setTimeout}, or the
   * platform default. Reading it does no I/O.
   */
  readonly timeout: number
  /** Reads 4 pages (16 bytes) starting at `pageOffset` with READ (0x30). Wraps at the end of memory. */
  readPages(pageOffset: number): Promise<ArrayBuffer>
  /** Writes one 4-byte page with WRITE (0xA2). */
  writePage(page: number, data: ArrayBuffer): Promise<void>
  /**
   * Reads `pageCount` pages starting at `firstPage` in one native call. Uses FAST_READ (0x3A) on
   * tags whose GET_VERSION reports NTAG or Ultralight EV1, otherwise READ (0x30). On iOS, which
   * cannot wake a tag that rejected GET_VERSION, it uses FAST_READ only after
   * {@linkcode MifareUltralight.getVersion} identified such a tag on this handle.
   */
  readPageRange(firstPage: number, pageCount: number): Promise<ArrayBuffer>
  /**
   * Reads and decodes GET_VERSION (0x60). Rejects on tags without it, such as the original Ultralight.
   * iOS cannot wake a tag after a rejected command, so there the tag answers nothing more until it is
   * discovered again, for example after `restartPolling()`.
   */
  getVersion(): Promise<MifareUltralightVersion>
  /** Authenticates with a 4-byte password (PWD_AUTH, 0x1B) and returns the 2-byte PACK. */
  authenticatePassword(password: ArrayBuffer): Promise<ArrayBuffer>
  /** Reads the 32-byte NXP originality signature (READ_SIG, 0x3C). */
  readSignature(): Promise<ArrayBuffer>
  /**
   * Sets the transceive timeout in milliseconds. The value is kept and re-applied on every
   * {@linkcode MifareUltralight.connect}. No effect on iOS.
   */
  setTimeout(timeoutMs: number): Promise<void>
}
