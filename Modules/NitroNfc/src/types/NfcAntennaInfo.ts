import type { Nfc } from '../specs/Nfc.nitro'

/**
 * The position of one NFC antenna, in millimeters from the top-left corner of the device
 * in its default orientation.
 *
 * @see {@linkcode NfcAntennaInfo.antennas}
 */
export interface NfcAntennaPosition {
  /** Millimeters from the left edge. */
  x: number
  /** Millimeters from the top edge. */
  y: number
}

/**
 * Where the device's NFC antennas are, so the UI can show users where to hold a tag.
 *
 * @see {@linkcode Nfc.getAntennaInfo}
 */
export interface NfcAntennaInfo {
  /** The device width in millimeters. */
  deviceWidth: number
  /** The device height in millimeters. */
  deviceHeight: number
  /** Whether the device is foldable. */
  isFoldable: boolean
  /** The device's NFC antennas. */
  antennas: NfcAntennaPosition[]
}
