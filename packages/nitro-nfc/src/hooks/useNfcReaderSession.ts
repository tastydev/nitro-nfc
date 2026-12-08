import { useEffect, useRef, useState } from 'react'
import { Nfc } from '../specs/Nfc.nitro'
import type { NfcTag } from '../specs/NfcTag.nitro'
import type { NfcReaderSessionOptions } from '../types/NfcReaderSessionOptions'

/**
 * Controls {@linkcode useNfcReaderSession}.
 */
export interface UseNfcReaderSessionConfig {
  /** Whether the session runs. Set it from screen focus or a scan toggle. */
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
  const optionsKey = JSON.stringify(options)

  useEffect(() => {
    onTagRef.current = onTag
    optionsRef.current = options
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: optionsKey recreates the session when the options' content changes; the effect reads them through optionsRef.
  useEffect(() => {
    if (!config.enabled) return undefined
    const session = Nfc.createReaderSession(optionsRef.current)
    let isCurrent = true
    const tagSubscription = session.addOnTagDiscoveredListener((tag) => onTagRef.current(tag))
    const invalidatedSubscription = session.addOnInvalidatedListener((_reason, message) => {
      if (!isCurrent) return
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
      tagSubscription.remove()
      invalidatedSubscription.remove()
      session.stop()
      setIsActive(false)
    }
  }, [config.enabled, optionsKey])

  return { isActive, error }
}
