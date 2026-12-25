import { useState, useSyncExternalStore } from 'react'
import { Nfc } from '../specs/Nfc.nitro'
import type { ListenerSubscription } from '../types/ListenerSubscription'
import { NfcAdapterState } from '../types/NfcAdapterState'

/**
 * The NFC availability returned by {@linkcode useNfcAdapterState}.
 */
export interface NfcAdapterStatus {
  /** Whether the device has NFC. */
  isSupported: boolean
  /** Whether NFC is turned on. */
  isEnabled: boolean
  /** The latest transition reported since the component mounted, or `undefined` before the first change. */
  state: NfcAdapterState | undefined
}

// All components share one native listener. It exists only while a component needs it.
const listeners = new Set<(state: NfcAdapterState) => void>()
let nativeSubscription: ListenerSubscription | undefined

function addAdapterStateListener(listener: (state: NfcAdapterState) => void): () => void {
  nativeSubscription ??= Nfc.addOnAdapterStateChangedListener((state) => {
    for (const notify of listeners) notify(state)
  })
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    nativeSubscription?.remove()
    nativeSubscription = undefined
  }
}

/**
 * The status of one component. It is not shared, so what a component sees never depends on which
 * others are mounted. Reading NFC is a system service call on Android, so it is read when the
 * component mounts and subscribes, and never while rendering again.
 */
function createStatusStore() {
  const isSupported = Nfc.isSupported
  let status: NfcAdapterStatus = { isSupported, isEnabled: isSupported && Nfc.isEnabled(), state: undefined }
  return {
    getSnapshot: () => status,
    subscribe: (onChange: () => void) => {
      if (!isSupported) return () => undefined
      const unsubscribe = addAdapterStateListener((state) => {
        if (state === status.state) return
        status = { isSupported, isEnabled: state === NfcAdapterState.On, state }
        onChange()
      })
      // NFC may have changed since the first render. React compares the snapshots again after
      // subscribing, so it picks this up.
      const isEnabled = Nfc.isEnabled()
      if (isEnabled !== status.isEnabled) status = { isSupported, isEnabled, state: undefined }
      return unsubscribe
    },
  }
}

/**
 * Tracks whether NFC is supported and turned on, updating when the user toggles NFC.
 *
 * The returned object keeps its identity until something changes, so it can be passed to `memo`
 * components and hook dependencies as is.
 */
export function useNfcAdapterState(): NfcAdapterStatus {
  const [store] = useState(createStatusStore)
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
