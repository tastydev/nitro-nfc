import { Android, iOS } from 'nitro-core'
import type { NfcVRequest } from '../types/NfcVRequest'
import type { NfcVSystemInfo } from '../types/NfcVSystemInfo'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/NfcV'

/**
 * ISO 15693 access (Android `NfcV`, iOS `NFCISO15693Tag`).
 *
 * Responses of {@linkcode NfcV.sendRequest} start with the response flags byte. The block helpers
 * check it and reject with `io-failure` when the tag reports an error.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcV' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcV' } })
export declare class NfcV extends NfcTransceiver {
  /** The DSFID from discovery. `undefined` on iOS; use {@linkcode NfcV.getSystemInfo}. */
  readonly dsfId?: number
  /** The response flags from discovery. `undefined` on iOS. */
  readonly responseFlags?: number
  /** The IC manufacturer code from the UID, such as `0x04` for NXP. */
  readonly icManufacturerCode: number
  /**
   * Sends one ISO 15693 request and returns the raw response, starting with its flags byte.
   */
  sendRequest(request: NfcVRequest): Promise<ArrayBuffer>
  /**
   * Reads `count` blocks starting at `firstBlock` in as few requests as possible and returns their
   * concatenated data. Uses extended commands for block numbers above 255, and falls back to
   * single-block reads when the tag rejects multi-block reads.
   */
  readBlocks(firstBlock: number, count: number): Promise<ArrayBuffer>
  /**
   * Writes one block. `data` must be exactly one block long.
   */
  writeBlock(block: number, data: ArrayBuffer): Promise<void>
  /**
   * Reads and decodes the tag's system information.
   */
  getSystemInfo(): Promise<NfcVSystemInfo>
}
