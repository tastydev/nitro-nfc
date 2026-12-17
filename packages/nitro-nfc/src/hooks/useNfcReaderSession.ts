import { useCallback, useEffect, useRef, useState } from 'react'
import { Nfc } from '../specs/Nfc.nitro'
import type { NfcReaderSession } from '../specs/NfcReaderSession.nitro'
import type { NfcTag } from '../specs/NfcTag.nitro'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'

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
  const [error, setError] = useState<Error | undefined>(undefined)
  const onTagRef = useRef(onTag)
  const optionsRef = useRef(options)
  const sessionRef = useRef<NfcReaderSession | undefined>(undefined)
  const optionsKey = JSON.stringify(options)

  useEffect(() => {
    onTagRef.current = onTag
    optionsRef.current = options
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: optionsKey recreates the session when the options' content changes; the effect reads them through optionsRef.
  useEffect(() => {
    if (!config.enabled) return undefined
    const session = Nfc.createReaderSession(optionsRef.current)
    sessionRef.current = session
    let isCurrent = true
    const tagSubscription = session.addOnTagDiscoveredListener((tag) => {
      if (isCurrent && session.isActive) onTagRef.current(tag)
    })
    const invalidatedSubscription = session.addOnInvalidatedListener((_reason, message) => {
      if (!isCurrent) return
      isCurrent = false
      setIsActive(false)
      setError(new Error(`[nitro-nfc:session-invalidated] ${message}`))
    })
    setError(undefined)
    session.start().then(
      () => {
        if (isCurrent) setIsActive(true)
      },
      (startError: unknown) => {
        if (!isCurrent) return
        setIsActive(false)
        setError(toError(startError))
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

  return { isActive, error, restartPolling, setAlertMessage }
}
