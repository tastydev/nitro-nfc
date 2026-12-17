import type { Nfc } from '../specs/Nfc.nitro'
import type { NfcTechnology } from './NfcTechnology'

/**
 * How long one radio operation of a technology handle took, measured natively on the NFC I/O thread.
 * Reported by {@linkcode Nfc.addOnIoTimingListener}.
 *
 * A caller's end-to-end time minus `queuedMs` and `durationMs` is the cost of crossing between
 * JavaScript and native code.
 */
export interface NfcIoTiming {
  /** The technology of the handle that ran the operation. */
  technology: NfcTechnology
  /** The handle method, such as `transceive`, `transceiveMany`, `sendApdu` or `readSector`. */
  operation: string
  /** Milliseconds from the call until the NFC thread started it, including waiting behind earlier operations. */
  queuedMs: number
  /** Milliseconds the operation ran on the NFC thread: radio time plus native processing. */
  durationMs: number
  /**
   * The duration of each radio exchange inside the operation, in order, in milliseconds. One entry
   * per frame of `transceive` and `transceiveMany`, per APDU of `sendApdu` (including GET RESPONSE),
   * per command of the Ultralight, ISO 15693 and MIFARE Classic batch reads. Empty for single platform
   * calls such as `connect` or `readMessage`, whose frames Android does not expose.
   */
  frameDurationsMs: number[]
  /** Whether the operation succeeded. */
  succeeded: boolean
  /** Optional caller-supplied correlation ID for transceive and transceiveMany. */
  timingId?: string
}
