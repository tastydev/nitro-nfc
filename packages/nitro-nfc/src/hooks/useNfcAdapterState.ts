import { useEffect, useState } from 'react'
import { Nfc } from '../specs/Nfc.nitro'
import { NfcAdapterState } from '../types/NfcAdapterState'

/**
 * The NFC availability returned by {@linkcode useNfcAdapterState}.
 */
export interface NfcAdapterStatus {
  /** Whether the device has NFC. */
  isSupported: boolean
  /** Whether NFC is turned on. */
  isEnabled: boolean
  /** The latest reported transition, or `undefined` before the first change. */
  state: NfcAdapterState | undefined
}

/**
 * Tracks whether NFC is supported and turned on, updating when the user toggles NFC.
 */
export function useNfcAdapterState(): NfcAdapterStatus {
  const [isEnabled, setIsEnabled] = useState(() => Nfc.isSupported && Nfc.isEnabled())
  const [state, setState] = useState<NfcAdapterState | undefined>(undefined)

  useEffect(() => {
    if (!Nfc.isSupported) return undefined
    const subscription = Nfc.addOnAdapterStateChangedListener((nextState) => {
      setState(nextState)
      setIsEnabled(nextState === NfcAdapterState.On)
    })
    // NFC may have changed between the first render and subscribing.
    setIsEnabled(Nfc.isEnabled())
    return () => subscription.remove()
  }, [])

  return { isSupported: Nfc.isSupported, isEnabled, state }
}
