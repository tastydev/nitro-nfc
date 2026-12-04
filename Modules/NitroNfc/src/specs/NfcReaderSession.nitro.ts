import { Android, iOS, type HybridObject } from 'nitro-core'
import type { ListenerSubscription } from '../types/ListenerSubscription'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'
import type { NfcSessionInvalidationReason } from '../types/NfcSessionInvalidationReason'
import type { Nfc } from './Nfc.nitro'
import type { NfcTag } from './NfcTag.nitro'

export * from '#nitro/NfcReaderSession'

/**
 * A tag reading session, created by {@linkcode Nfc.createReaderSession} with
 * {@linkcode NfcReaderSessionOptions}.
 *
 * On Android it drives `NfcAdapter.enableReaderMode`: it arms reader mode while the app is in the
 * foreground and re-arms it after pauses, rotation and NFC being turned back on. On iOS it wraps an
 * `NFCTagReaderSession` and its system sheet.
 *
 * Tags and technology handles from a session are valid only while it is active. After
 * {@linkcode NfcReaderSession.stop}, their I/O rejects with `session-invalidated`.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridNfcReaderSession' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNfcReaderSession' } })
export declare class NfcReaderSession extends HybridObject {
  /**
   * Whether the session has started and has not stopped or been invalidated.
   */
  readonly isActive: boolean
  /**
   * Starts reading. Resolves once the reader is armed. Rejects with `not-supported`,
   * `not-enabled`, `invalid-argument` (no technologies) or `session-active` (another session is
   * running). A stopped session cannot be started again; create a new one.
   */
  start(): Promise<void>
  /**
   * Stops reading and closes the connections of this session's tags. On iOS a non-empty
   * `errorMessage` is shown in the sheet as a failure; Android ignores it.
   */
  stop(errorMessage?: string): void
  /**
   * Continues scanning for another tag. iOS stops polling after each detection, so call this to
   * read the next tag without closing the sheet. Android polls continuously, so this does nothing.
   */
  restartPolling(): void
  /**
   * Updates the text of the iOS scanning sheet. Does nothing on Android.
   */
  setAlertMessage(message: string): void
  /**
   * Adds a listener for discovered tags. When several tags are detected at once, each one is
   * delivered and the app chooses.
   */
  addOnTagDiscoveredListener(listener: (tag: NfcTag) => void): ListenerSubscription
  /**
   * Adds a listener for the session ending without {@linkcode NfcReaderSession.stop}, such as the
   * user dismissing the iOS sheet or the iOS 60 second limit.
   */
  addOnInvalidatedListener(
    listener: (reason: NfcSessionInvalidationReason, message: string) => void,
  ): ListenerSubscription
}
