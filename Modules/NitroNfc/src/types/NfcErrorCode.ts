import type { getNfcErrorCode } from '../utils/getNfcErrorCode'

/**
 * The code in a `nitro-nfc` error message (`[nitro-nfc:<code>] …`), read with
 * {@linkcode getNfcErrorCode}.
 */
export type NfcErrorCode =
  | 'tag-lost'
  | 'io-failure'
  | 'not-connected'
  | 'authentication-failed'
  | 'not-writable'
  | 'message-too-large'
  | 'invalid-argument'
  | 'session-active'
  | 'session-invalidated'
  | 'not-enabled'
  | 'not-supported'
  | 'not-implemented'
  | 'timeout'
