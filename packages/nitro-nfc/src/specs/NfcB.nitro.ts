import { Android, iOS } from 'nitro-core'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/NfcB'

/**
 * ISO 14443-3B access (Android `NfcB`). Android only.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcB' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcB' } })
export declare class NfcB extends NfcTransceiver {
  /** The application data from ATQB. */
  readonly applicationData: ArrayBuffer
  /** The protocol info from ATQB. */
  readonly protocolInfo: ArrayBuffer
}
