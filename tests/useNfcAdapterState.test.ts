import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { act } from 'react'
import { adapter, Nfc, resetNfc } from './support/fakeNfc'
import { renderHook } from './support/renderHook'
import type { RootOptions } from 'test-renderer'
import { NfcAdapterState } from '../packages/nitro-nfc/src/types/NfcAdapterState'

const { useNfcAdapterState } = await import('../packages/nitro-nfc/src/hooks/useNfcAdapterState')

const mounted: { unmount: () => Promise<void> }[] = []
async function mount(options?: RootOptions) {
  const hook = await renderHook(useNfcAdapterState, {}, options)
  mounted.push(hook)
  return hook
}

beforeEach(resetNfc)
// The native listener is shared by all components, so a hook left mounted would leak into the next test.
afterEach(async () => {
  for (const hook of mounted.splice(0)) await hook.unmount()
})

test('reports whether NFC is on before any transition', async () => {
  for (const isEnabled of [true, false]) {
    adapter.isEnabled = isEnabled
    const hook = await mount()
    expect(hook.current).toEqual({ isSupported: true, isEnabled, state: undefined })
    await hook.unmount()
  }
})

test('a device without NFC is never asked for its adapter', async () => {
  Nfc.isSupported = false
  const hook = await mount()
  expect(hook.current).toEqual({ isSupported: false, isEnabled: false, state: undefined })
  expect(Nfc.isEnabled).not.toHaveBeenCalled()
  expect(Nfc.addOnAdapterStateChangedListener).not.toHaveBeenCalled()
})

test('follows NFC being turned off and on again', async () => {
  const hook = await mount()
  const transitions: [NfcAdapterState, boolean][] = [
    [NfcAdapterState.TurningOff, false],
    [NfcAdapterState.Off, false],
    [NfcAdapterState.TurningOn, false],
    [NfcAdapterState.On, true],
  ]
  for (const [state, isEnabled] of transitions) {
    await act(async () => adapter.emit(state))
    expect(hook.current).toEqual({ isSupported: true, isEnabled, state })
  }
})

test('a change between the first render and subscribing is not missed', async () => {
  Nfc.addOnAdapterStateChangedListener.mockImplementation(() => {
    adapter.isEnabled = false
    return { remove: () => {} }
  })
  const hook = await mount()
  expect(hook.results[0].isEnabled).toBe(true)
  expect(hook.current.isEnabled).toBe(false)
})

test('components share one native listener until the last one unmounts', async () => {
  const first = await mount()
  const second = await mount()
  expect(Nfc.addOnAdapterStateChangedListener).toHaveBeenCalledTimes(1)
  await act(async () => adapter.emit(NfcAdapterState.Off))
  for (const hook of [first, second]) {
    expect(hook.current).toEqual({ isSupported: true, isEnabled: false, state: NfcAdapterState.Off })
  }

  await first.unmount()
  expect(adapter.listeners.size).toBe(1)
  await act(async () => adapter.emit(NfcAdapterState.On))
  expect(second.current).toEqual({ isSupported: true, isEnabled: true, state: NfcAdapterState.On })

  await second.unmount()
  expect(adapter.listeners.size).toBe(0)
  await mount()
  expect(adapter.listeners.size).toBe(1)
})

test('a component does not see transitions from before it mounted', async () => {
  const earlier = await mount()
  await act(async () => adapter.emit(NfcAdapterState.On))
  const later = await mount()
  expect(earlier.current.state).toBe(NfcAdapterState.On)
  expect(later.results.map((status) => status.state)).toEqual(later.results.map(() => undefined))
})

test('a component mounted before a transition is reported still starts with the current value', async () => {
  await mount()
  adapter.isEnabled = false
  const later = await mount()
  expect(later.results[0].isEnabled).toBe(false)
  expect(later.current.isEnabled).toBe(false)
})

test('rendering again returns the same object without asking the system', async () => {
  const hook = await mount()
  const status = hook.current
  Nfc.isEnabled.mockClear()
  await hook.rerender({ unrelated: 1 })
  expect(hook.results.length).toBeGreaterThan(1)
  expect(hook.current).toBe(status)
  expect(Nfc.isEnabled).not.toHaveBeenCalled()
})

test('a repeated transition does not render again', async () => {
  const hook = await mount()
  await act(async () => adapter.emit(NfcAdapterState.Off))
  const renders = hook.results.length
  await act(async () => adapter.emit(NfcAdapterState.Off))
  expect(hook.results.length).toBe(renders)
})

test('nothing from an earlier listener survives the last unmount', async () => {
  const hook = await mount()
  const [queued] = adapter.listeners
  await act(async () => adapter.emit(NfcAdapterState.TurningOff))
  await hook.unmount()
  queued(NfcAdapterState.Off)

  adapter.isEnabled = true
  const remounted = await mount()
  expect(remounted.results[0]).toEqual({ isSupported: true, isEnabled: true, state: undefined })
})

test('Strict Mode keeps one listener and React reports no problem', async () => {
  const consoleError = spyOn(console, 'error')
  try {
    const hook = await mount({ isStrictMode: true })
    expect(adapter.listeners.size).toBe(1)
    await act(async () => adapter.emit(NfcAdapterState.Off))
    expect(hook.current.state).toBe(NfcAdapterState.Off)
    await hook.unmount()
    expect(adapter.listeners.size).toBe(0)
    // React logs an error when getSnapshot returns a new object for an unchanged store.
    expect(consoleError).not.toHaveBeenCalled()
  } finally {
    consoleError.mockRestore()
  }
})
