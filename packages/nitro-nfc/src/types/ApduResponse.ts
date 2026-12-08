import type { IsoDep } from '../specs/IsoDep.nitro'

/**
 * An ISO 7816-4 response APDU returned by {@linkcode IsoDep.sendApdu}, after the native side
 * followed `61xx` (more data) and `6Cxx` (wrong length) status words.
 */
export interface ApduResponse {
  /** The response data, without the status word. */
  data: ArrayBuffer
  /** The status word SW1SW2, such as `0x9000` for success. */
  statusWord: number
}
