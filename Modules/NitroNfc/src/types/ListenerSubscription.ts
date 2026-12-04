import type { Nfc } from '../specs/Nfc.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'

/**
 * Owns one listener registration, such as one added with
 * {@linkcode Nfc.addOnAdapterStateChangedListener} or
 * {@linkcode NfcReaderSession.addOnTagDiscoveredListener}.
 */
export interface ListenerSubscription {
  /**
   * Removes the listener owned by this subscription. Later events are not delivered to it.
   */
  remove: () => void
}
