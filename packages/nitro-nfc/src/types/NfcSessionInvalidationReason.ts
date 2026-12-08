import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'

/**
 * Why an {@linkcode NfcReaderSession} ended without the app calling
 * {@linkcode NfcReaderSession.stop}.
 *
 * @see {@linkcode NfcReaderSession.addOnInvalidatedListener}
 */
export enum NfcSessionInvalidationReason {
  /** The user dismissed the iOS scanning sheet. */
  UserCanceled,
  /** The iOS session reached its 60 second limit. */
  Timeout,
  /** The system ended the session, for example because the host Activity was destroyed. */
  SystemError,
}
