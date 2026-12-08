import { Android, iOS, type HybridObject } from 'nitro-core'
import type { ListenerSubscription } from '../types/ListenerSubscription'
import type { NdefMessage } from '../types/NdefMessage'
import type { NfcAdapterState } from '../types/NfcAdapterState'
import type { NfcAntennaInfo } from '../types/NfcAntennaInfo'
import type { NfcIoTiming } from '../types/NfcIoTiming'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'
import type { NfcReaderSession } from './NfcReaderSession.nitro'
import type { NfcTag } from './NfcTag.nitro'

export * from '#nitro/Nfc'

/**
 * The entry point of `nitro-nfc`: adapter state, reader sessions, and tags that launched or
 * reached the app outside a session.
 *
 * @see {@linkcode Nfc.createReaderSession}
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfc' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfc' } })
export declare class Nfc extends HybridObject {
  /**
   * Whether the device has NFC reading hardware. Cached after the first read.
   */
  static readonly isSupported: boolean
  /**
   * Whether the device can read MIFARE Classic tags. Android reports this only for devices
   * with an NXP controller; always `false` on iOS. Cached after the first read.
   */
  static readonly isMifareClassicSupported: boolean
  /**
   * Whether NFC is turned on. On iOS, where NFC cannot be turned off, it equals
   * {@linkcode Nfc.isSupported}.
   */
  static isEnabled(): boolean
  /**
   * Opens the system NFC settings so the user can turn NFC on. Does nothing on iOS.
   */
  static openSettings(): void
  /**
   * Adds a listener for NFC being turned on or off. Never fires on iOS.
   */
  static addOnAdapterStateChangedListener(listener: (state: NfcAdapterState) => void): ListenerSubscription
  /**
   * Creates a reader session with the given options. Nothing is armed until
   * {@linkcode NfcReaderSession.start} is called.
   */
  static createReaderSession(options: NfcReaderSessionOptions): NfcReaderSession
  /**
   * Returns where the device's NFC antennas are, on Android 14 and newer.
   * `undefined` on older Android versions and on iOS.
   */
  static getAntennaInfo(): NfcAntennaInfo | undefined
  /**
   * Returns the NDEF message of the tag that launched the app, if any. On iOS this comes from
   * background tag reading through a universal link.
   */
  static getLaunchMessage(): NdefMessage | undefined
  /**
   * Returns the tag that launched the app, if any. Android only; always `undefined` on iOS,
   * which delivers only the message. The tag is usable for I/O only while it stays in range.
   */
  static getLaunchTag(): NfcTag | undefined
  /**
   * Forgets the launch message and tag, so later calls return `undefined`.
   */
  static clearLaunch(): void
  /**
   * Adds a listener for NDEF tags delivered to the running app while no reader session is
   * active, through the app's NDEF intent filters (Android) or universal links (iOS).
   * The newest event received before the first listener is added is delivered to it.
   * `tag` is always `undefined` on iOS.
   */
  static addOnBackgroundNdefListener(
    listener: (message: NdefMessage, tag: NfcTag | undefined) => void,
  ): ListenerSubscription
  /**
   * Adds a listener that receives an {@linkcode NfcIoTiming} for every radio operation of every
   * technology handle, measured natively. Timing is recorded only while a listener exists, so there is
   * no cost otherwise. Events arrive asynchronously after each operation completes.
   */
  static addOnIoTimingListener(listener: (timing: NfcIoTiming) => void): ListenerSubscription
}
