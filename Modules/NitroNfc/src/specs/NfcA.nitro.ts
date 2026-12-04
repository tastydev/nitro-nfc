import { Android, iOS } from 'nitro-core'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/NfcA'

/**
 * ISO 14443-3A access (Android `NfcA`, iOS `NFCMiFareTag.sendMiFareCommand`).
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcA' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcA' } })
export declare class NfcA extends NfcTransceiver {
  /** The ATQA bytes. `undefined` on iOS. */
  readonly atqa?: ArrayBuffer
  /** The SAK byte. `undefined` on iOS. */
  readonly sak?: number
  /**
   * The transceive timeout in milliseconds set with {@linkcode NfcA.setTimeout}, or the platform
   * default. Reading it does no I/O.
   */
  readonly timeout: number
  /**
   * Sets the transceive timeout in milliseconds. The value is kept and re-applied on every
   * {@linkcode NfcA.connect}. No effect on iOS.
   */
  setTimeout(timeoutMs: number): Promise<void>
}
