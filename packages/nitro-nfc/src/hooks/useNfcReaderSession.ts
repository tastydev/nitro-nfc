import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Nfc } from '../specs/Nfc.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'
import type { NfcTag } from '../specs/NfcTag.nitro'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'
import type { NfcSessionInvalidationReason } from '../types/NfcSessionInvalidationReason'

/**
 * Controls {@linkcode useNfcReaderSession}.
 */
export interface UseNfcReaderSessionConfig {
  /**
   * Whether the session runs. Set it from screen focus or a scan toggle. On iOS the scanning sheet
   * covers the app, so start it from a user action such as a scan button.
   */
  enabled: boolean
}

/**
 * The state of the session run by {@linkcode useNfcReaderSession}.
 */
export interface NfcReaderSessionStatus {
  /** Whether the reader is armed. */
  isActive: boolean
  /** Why the session failed to start or ended, or `undefined`. */
  error: Error | undefined
  /**
   * Why a running session ended on its own, such as the user dismissing the iOS sheet. Set together
   * with `error` and kept until the next session starts. `undefined` when the session failed to start.
   * Compare it with a {@linkcode NfcSessionInvalidationReason} or `undefined`: `UserCanceled` is `0`,
   * so it is falsy.
   */
  invalidationReason: NfcSessionInvalidationReason | undefined
  /**
   * Continues scanning for another tag. iOS stops polling after each detection, so call it once a
   * tag is handled to read the next one in the same sheet. Tags discovered earlier become invalid.
   * Does nothing on Android or while no session runs. See {@linkcode NfcReaderSession.restartPolling}.
   */
  restartPolling: () => void
  /**
   * Updates the text of the iOS scanning sheet. Does nothing on Android or while no session runs.
   * See {@linkcode NfcReaderSession.setAlertMessage}.
   */
  setAlertMessage: (message: string) => void
}

/** Kept in one state, so an error and its reason always change together. */
interface SessionFailure {
  error: Error
  invalidationReason: NfcSessionInvalidationReason | undefined
  /** The options of the session that failed, or `undefined` once the hook was disabled. */
  sessionKey: string | undefined
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error))
}

/**
 * Runs a reader session while `config.enabled` is `true` and calls `onTag` for each discovered tag.
 * The session is recreated when the options change, and stopped on unmount or when disabled.
 */
export function useNfcReaderSession(
  options: NfcReaderSessionOptions,
  onTag: (tag: NfcTag) => void,
  config: UseNfcReaderSessionConfig,
): NfcReaderSessionStatus {
  const [isActive, setIsActive] = useState(false)
  const [failure, setFailure] = useState<SessionFailure | undefined>(undefined)
  const sessionRef = useRef<NfcReaderSession | undefined>(undefined)
  const optionsKey = JSON.stringify(options)

  // Disabling keeps the failure, and the next session starts without it. Clearing it while rendering,
  // not only in the effect below, keeps the app's own effects from seeing the old reason and turning
  // the new session off.
  const sessionKey = config.enabled ? optionsKey : undefined
  if (failure !== undefined && failure.sessionKey !== sessionKey) {
    setFailure(sessionKey === undefined ? { ...failure, sessionKey } : undefined)
  }

  // Effect events read the latest props without recreating the session when their identity changes.
  const createSession = useEffectEvent(() => Nfc.createReaderSession(options))
  const handleTag = useEffectEvent(onTag)

  // Depends on optionsKey, not options, so only a change in their content recreates the session.
  useEffect(() => {
    if (!config.enabled) return undefined
    const session = createSession()
    sessionRef.current = session
    let isCurrent = true
    const tagSubscription = session.addOnTagDiscoveredListener((tag) => {
      if (isCurrent && session.isActive) handleTag(tag)
    })
    const invalidatedSubscription = session.addOnInvalidatedListener((invalidationReason, message) => {
      if (!isCurrent) return
      isCurrent = false
      setIsActive(false)
      const error = new Error(`[nitro-nfc:session-invalidated] ${message}`)
      setFailure({ error, invalidationReason, sessionKey: optionsKey })
    })
    // Also covers effects that run again without a render, such as when an Activity is shown.
    setFailure(undefined)
    session.start().then(
      () => {
        if (isCurrent) setIsActive(true)
      },
      (startError: unknown) => {
        if (!isCurrent) return
        setIsActive(false)
        setFailure({ error: toError(startError), invalidationReason: undefined, sessionKey: optionsKey })
      },
    )
    return () => {
      isCurrent = false
      if (sessionRef.current === session) sessionRef.current = undefined
      tagSubscription.remove()
      invalidatedSubscription.remove()
      session.stop()
      setIsActive(false)
    }
  }, [config.enabled, optionsKey])

  const restartPolling = useCallback(() => {
    if (sessionRef.current?.isActive === true) sessionRef.current.restartPolling()
  }, [])
  const setAlertMessage = useCallback((message: string) => {
    sessionRef.current?.setAlertMessage(message)
  }, [])

  return {
    isActive,
    error: failure?.error,
    invalidationReason: failure?.invalidationReason,
    restartPolling,
    setAlertMessage,
  }
}
