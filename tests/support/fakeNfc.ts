import { mock } from 'bun:test'
import type {
  Nfc as NativeNfc,
  NfcAdapterState,
  NfcReaderSession,
  NfcSessionInvalidationReason,
  NfcTag,
} from '../../packages/nitro-nfc/src'

// Stands in for the native `Nfc` root, typed against the specs so that a changed spec fails the typecheck here.
// Bun's module mocks apply to the whole test process, so this is the only file that mocks the spec: a second
// mock would replace this one in every test file.
const adapterListeners = new Set<(state: NfcAdapterState) => void>()

export const adapter = {
  isEnabled: true,
  /** The native listeners that are registered right now. */
  listeners: adapterListeners,
  /** Delivers a transition to the registered listeners, as the platform does. */
  emit(state: NfcAdapterState) {
    for (const listener of [...adapterListeners]) listener(state)
  },
}

function addAdapterListener(listener: (state: NfcAdapterState) => void) {
  adapterListeners.add(listener)
  return {
    remove: () => {
      adapterListeners.delete(listener)
    },
  }
}

export const Nfc = {
  isSupported: true,
  isEnabled: mock<typeof NativeNfc.isEnabled>(() => adapter.isEnabled),
  addOnAdapterStateChangedListener: mock<typeof NativeNfc.addOnAdapterStateChangedListener>(addAdapterListener),
  createReaderSession: mock<typeof NativeNfc.createReaderSession>(),
}

/** Restores an enabled adapter without listeners and forgets every call. */
export function resetNfc() {
  adapter.isEnabled = true
  adapterListeners.clear()
  Nfc.isSupported = true
  Nfc.isEnabled.mockReset().mockImplementation(() => adapter.isEnabled)
  Nfc.addOnAdapterStateChangedListener.mockReset().mockImplementation(addAdapterListener)
  Nfc.createReaderSession.mockReset()
}

/** Makes `Nfc.createReaderSession` return a new fake session, which starts successfully unless `start` says otherwise. */
export function mockReaderSession(start: NfcReaderSession['start'] = async () => {}) {
  const tagSubscription = { remove: mock() }
  const invalidatedSubscription = { remove: mock() }
  let onTag: ((tag: NfcTag) => void) | undefined
  let onInvalidated: ((reason: NfcSessionInvalidationReason, message: string) => void) | undefined
  const members = {
    isActive: true,
    start: mock(start),
    stop: mock<NfcReaderSession['stop']>(),
    restartPolling: mock<NfcReaderSession['restartPolling']>(),
    setAlertMessage: mock<NfcReaderSession['setAlertMessage']>(),
    addOnTagDiscoveredListener: mock<NfcReaderSession['addOnTagDiscoveredListener']>((listener) => {
      onTag = listener
      return tagSubscription
    }),
    addOnInvalidatedListener: mock<NfcReaderSession['addOnInvalidatedListener']>((listener) => {
      onInvalidated = listener
      return invalidatedSubscription
    }),
  } satisfies Partial<NfcReaderSession>
  // The base members of a HybridObject are left out.
  Nfc.createReaderSession.mockReturnValue(members as unknown as NfcReaderSession)
  return {
    ...members,
    tagSubscription,
    invalidatedSubscription,
    /** Delivers a tag, also after the listener was removed, like a call that was already queued. */
    discover: (tag: NfcTag) => onTag?.(tag),
    /** Ends the session as the platform does. */
    invalidate: (reason: NfcSessionInvalidationReason, message: string) => onInvalidated?.(reason, message),
  }
}

mock.module('../../packages/nitro-nfc/src/specs/Nfc.nitro', () => ({ Nfc }))
