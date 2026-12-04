import type { Nfc } from '../specs/Nfc.nitro'

/**
 * The power state of the device's NFC adapter, reported by
 * {@linkcode Nfc.addOnAdapterStateChangedListener}.
 */
export enum NfcAdapterState {
  /** NFC is turned off. */
  Off = 1,
  /** NFC is turning on. */
  TurningOn = 2,
  /** NFC is on and can read tags. */
  On = 3,
  /** NFC is turning off. */
  TurningOff = 4,
}
