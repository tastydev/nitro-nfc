import { Android, iOS } from 'nitro-core'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/NfcF'

/**
 * FeliCa (JIS 6319-4) access (Android `NfcF`, iOS `NFCFeliCaTag`).
 *
 * {@linkcode NfcF.transceive} takes and returns packets **without** the leading length byte on
 * both platforms: Android adds it to commands and strips it from responses.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcF' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcF' } })
export declare class NfcF extends NfcTransceiver {
  /** The current system code, 2 bytes. */
  readonly systemCode: ArrayBuffer
  /** The manufacturer parameter (PMm), 8 bytes. `undefined` on iOS. */
  readonly manufacturer?: ArrayBuffer
  /**
   * The transceive timeout in milliseconds set with {@linkcode NfcF.setTimeout}, or the platform
   * default. Reading it does no I/O.
   */
  readonly timeout: number
  /**
   * Sets the transceive timeout in milliseconds. The value is kept and re-applied on every
   * {@linkcode NfcF.connect}. No effect on iOS.
   */
  setTimeout(timeoutMs: number): Promise<void>
}
