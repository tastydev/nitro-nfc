import { Android, iOS } from 'nitro-core'
import type { ApduCommand } from '../types/ApduCommand'
import type { ApduResponse } from '../types/ApduResponse'
import type { NfcTransceiver } from './NfcTagTechnology.nitro'

export * from '#nitro/IsoDep'

/**
 * ISO 14443-4 (ISO-DEP) access, used by smart cards such as payment cards, eIDs and DESFire
 * (Android `IsoDep`, iOS `NFCISO7816Tag`).
 */
@iOS({ language: 'swift', implementation: { className: 'HybridIsoDep' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridIsoDep' } })
export declare class IsoDep extends NfcTransceiver {
  /** The historical bytes of an ISO 14443-A card. `undefined` for type B. */
  readonly historicalBytes?: ArrayBuffer
  /** The higher layer response of an ISO 14443-B card. `undefined` for type A and on iOS. */
  readonly hiLayerResponse?: ArrayBuffer
  /** The application data from the ATQB of an ISO 14443-B card. `undefined` for type A. */
  readonly applicationData?: ArrayBuffer
  /** The application iOS selected on discovery. iOS only; `undefined` on Android. */
  readonly initialSelectedAid?: string
  /**
   * Whether extended-length APDUs are supported. Cached after the first read. On iOS, `true` for ISO 7816
   * tags and `false` for DESFire and Plus cards reached through their MIFARE interface.
   */
  readonly isExtendedLengthApduSupported: boolean
  /**
   * The transceive timeout in milliseconds set with {@linkcode IsoDep.setTimeout}, or the platform
   * default. Reading it does no I/O.
   */
  readonly timeout: number
  /**
   * Sets the transceive timeout in milliseconds. The value is kept and re-applied on every
   * {@linkcode IsoDep.connect}, because Android resets it on close. No effect on iOS.
   */
  setTimeout(timeoutMs: number): Promise<void>
  /**
   * Sends a command APDU and returns the response. Follows `61xx` (GET RESPONSE) and `6Cxx`
   * (re-send with the right Le) natively, without returning to JavaScript in between.
   * GET RESPONSE goes to the command's logical channel, 0–19. For a CLA with no ISO 7816-4 channel
   * encoding (`0x20`–`0x3F`, `0xA0`–`0xBF`, `0xFF`), the `61xx` response is returned as it is.
   */
  sendApdu(command: ApduCommand): Promise<ApduResponse>
}
