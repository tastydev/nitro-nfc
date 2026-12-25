import { Nfc } from '../specs/Nfc.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'
import type { NfcTag } from '../specs/NfcTag.nitro'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'
import type { NfcTechnology } from '../types/NfcTechnology'

/**
 * Options of {@linkcode withNfcTag}.
 */
export interface WithNfcTagOptions {
  /** Rejects with a `timeout` error when no matching tag arrives in time. `undefined` waits until the session ends. */
  timeoutMs?: number
  /** Only accepts tags that offer this technology; other tags are skipped and scanning continues. */
  technology?: NfcTechnology
  /** Display-safe failure text for the iOS sheet. The original error is only returned to the caller. */
  failureMessage?: string
}

function waitForTag(session: NfcReaderSession, options: WithNfcTagOptions): Promise<NfcTag> {
  return new Promise<NfcTag>((resolve, reject) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const subscriptions = [
      session.addOnTagDiscoveredListener((tag) => {
        if (settled) return
        finish()
        resolve(tag)
      }),
      session.addOnInvalidatedListener((_reason, message) => {
        finish()
        reject(new Error(`[nitro-nfc:session-invalidated] ${message}`))
      }),
    ]
    function finish() {
      if (settled) return
      settled = true
      clearTimeout(timer)
      for (const subscription of subscriptions) subscription.remove()
    }
    if (options.timeoutMs !== undefined) {
      timer = setTimeout(() => {
        finish()
        reject(new Error(`[nitro-nfc:timeout] No tag was found within ${options.timeoutMs} ms.`))
      }, options.timeoutMs)
    }
    session.start().catch((error: unknown) => {
      finish()
      reject(error)
    })
  })
}

/**
 * Scans for one tag and runs `operation` with it, the equivalent of react-native-nfc-manager's
 * `requestTechnology` + `getTag` + `cancelTechnologyRequest`. The session is stopped afterwards in
 * every case; when `operation` fails, iOS shows a generic or caller-supplied message in the scanning sheet.
 */
export async function withNfcTag<Result>(
  sessionOptions: NfcReaderSessionOptions,
  operation: (tag: NfcTag) => Promise<Result>,
  options: WithNfcTagOptions = {},
): Promise<Result> {
  const session = Nfc.createReaderSession(
    options.technology === undefined
      ? sessionOptions
      : {
          // Read through the original receiver so inherited getters can access private fields.
          technologies: sessionOptions.technologies,
          skipNdefCheck: sessionOptions.skipNdefCheck,
          playPlatformSounds: sessionOptions.playPlatformSounds,
          presenceCheckDelayMs: sessionOptions.presenceCheckDelayMs,
          alertMessage: sessionOptions.alertMessage,
          ndefOnly: sessionOptions.ndefOnly,
          requiredTechnology: options.technology,
        },
  )
  let tag: NfcTag
  try {
    tag = await waitForTag(session, options)
  } catch (error) {
    session.stop()
    throw error
  }
  try {
    const result = await operation(tag)
    session.stop()
    return result
  } catch (error) {
    session.stop(options.failureMessage?.trim() || 'NFC operation failed.')
    throw error
  }
}
