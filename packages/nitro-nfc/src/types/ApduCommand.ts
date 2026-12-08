import type { IsoDep } from '../specs/IsoDep.nitro'

/**
 * An ISO 7816-4 command APDU, sent with {@linkcode IsoDep.sendApdu}. The native side encodes
 * it, choosing the extended-length form automatically when `data` exceeds 255 bytes or `le`
 * exceeds 256.
 */
export interface ApduCommand {
  /** The class byte (CLA), 0–255. */
  cla: number
  /** The instruction byte (INS), 0–255. */
  ins: number
  /** Parameter byte P1, 0–255. */
  p1: number
  /** Parameter byte P2, 0–255. */
  p2: number
  /** The command data. `undefined` sends no Lc and data field. */
  data?: ArrayBuffer
  /**
   * The expected response length Le, 1–65536. 256 requests up to 256 bytes in short form.
   * `undefined` sends no Le field.
   */
  le?: number
}
