import type { NfcErrorCode } from '../types/NfcErrorCode'

const errorCodes: ReadonlySet<string> = new Set<NfcErrorCode>([
  'tag-lost',
  'io-failure',
  'not-connected',
  'authentication-failed',
  'not-writable',
  'message-too-large',
  'invalid-argument',
  'session-active',
  'session-invalidated',
  'not-enabled',
  'not-supported',
  'not-implemented',
  'timeout',
])
const codePattern = /\[nitro-nfc:([a-z-]+)\]/

/**
 * Returns the {@linkcode NfcErrorCode} of an error thrown or rejected by `nitro-nfc`, or `undefined`
 * for any other error.
 */
export function getNfcErrorCode(error: unknown): NfcErrorCode | undefined {
  const message = error instanceof Error ? error.message : String(error)
  const match = codePattern.exec(message)
  if (match === null) return undefined
  const code = match[1]
  if (code === undefined || !errorCodes.has(code)) return undefined
  return code as NfcErrorCode
}
