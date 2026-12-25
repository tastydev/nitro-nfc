import { beforeEach, expect, mock, test } from 'bun:test'
import { Activity, act, useEffect, useState } from 'react'
import { createRoot } from 'test-renderer'
import { mockReaderSession, Nfc, resetNfc } from './support/fakeNfc'
import { renderHook } from './support/renderHook'
import type { NfcReaderSessionOptions, NfcReaderSessionStatus, NfcTag } from '../packages/nitro-nfc/src'
import { NfcPollingTechnology } from '../packages/nitro-nfc/src/types/NfcPollingTechnology'
import { NfcSessionInvalidationReason } from '../packages/nitro-nfc/src/types/NfcSessionInvalidationReason'
import { defaultNfcReaderSessionOptions } from '../packages/nitro-nfc/src/utils/defaultNfcReaderSessionOptions'

const { useNfcReaderSession } = await import('../packages/nitro-nfc/src/hooks/useNfcReaderSession')

interface SessionProps {
  options: NfcReaderSessionOptions
  onTag: (tag: NfcTag) => void
  enabled: boolean
}

const options = defaultNfcReaderSessionOptions
const tag = {} as NfcTag

const renderSession = (props: SessionProps) =>
  renderHook((next: SessionProps) => useNfcReaderSession(next.options, next.onTag, { enabled: next.enabled }), props)

beforeEach(resetNfc)

test('arms the reader only while enabled', async () => {
  const session = mockReaderSession()
  const props = { options, onTag: mock(), enabled: false }
  const hook = await renderSession(props)
  expect(Nfc.createReaderSession).not.toHaveBeenCalled()
  expect(hook.current.isActive).toBe(false)

  await hook.rerender({ ...props, enabled: true })
  expect(session.start).toHaveBeenCalledTimes(1)
  expect(hook.current.isActive).toBe(true)

  await hook.rerender(props)
  expect(session.stop).toHaveBeenCalledTimes(1)
  expect(session.tagSubscription.remove).toHaveBeenCalledTimes(1)
  expect(session.invalidatedSubscription.remove).toHaveBeenCalledTimes(1)
  expect(hook.current.isActive).toBe(false)
  await hook.unmount()
})

test('unmounting stops the session and removes its listeners', async () => {
  const session = mockReaderSession()
  const hook = await renderSession({ options, onTag: mock(), enabled: true })
  await hook.unmount()
  expect(session.stop).toHaveBeenCalledTimes(1)
  expect(session.tagSubscription.remove).toHaveBeenCalledTimes(1)
  expect(session.invalidatedSubscription.remove).toHaveBeenCalledTimes(1)
})

test('a tag reaches the newest onTag without recreating the session', async () => {
  const session = mockReaderSession()
  const first = mock()
  const latest = mock()
  const hook = await renderSession({ options, onTag: first, enabled: true })
  await hook.rerender({ options, onTag: latest, enabled: true })
  session.discover(tag)
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledWith(tag)
  expect(Nfc.createReaderSession).toHaveBeenCalledTimes(1)
  await hook.unmount()
})

test('only a change in the content of the options recreates the session', async () => {
  const session = mockReaderSession()
  const onTag = mock()
  const hook = await renderSession({ options, onTag, enabled: true })
  await hook.rerender({ options: { ...options, technologies: [...options.technologies] }, onTag, enabled: true })
  expect(Nfc.createReaderSession).toHaveBeenCalledTimes(1)

  const nextSession = mockReaderSession()
  const nextOptions = { ...options, technologies: [NfcPollingTechnology.NfcV] }
  await hook.rerender({ options: nextOptions, onTag, enabled: true })
  expect(session.stop).toHaveBeenCalledTimes(1)
  expect(Nfc.createReaderSession).toHaveBeenLastCalledWith(nextOptions)
  expect(nextSession.start).toHaveBeenCalledTimes(1)
  expect(hook.current.isActive).toBe(true)
  await hook.unmount()
})

test('reports why the session ended until the next one starts', async () => {
  const { UserCanceled, Timeout, SystemError } = NfcSessionInvalidationReason
  const props = { options, onTag: mock(), enabled: true }
  for (const reason of [UserCanceled, Timeout, SystemError]) {
    const session = mockReaderSession()
    const hook = await renderSession(props)
    expect(hook.current.invalidationReason).toBeUndefined()

    await act(async () => session.invalidate(reason, 'ended'))
    expect(hook.current.isActive).toBe(false)
    expect(hook.current.invalidationReason).toBe(reason)
    expect(hook.current.error?.message).toBe('[nitro-nfc:session-invalidated] ended')

    await hook.rerender({ ...props, enabled: false })
    expect(hook.current.invalidationReason).toBe(reason)

    mockReaderSession()
    await hook.rerender(props)
    expect(hook.current.isActive).toBe(true)
    expect(hook.current.error).toBeUndefined()
    expect(hook.current.invalidationReason).toBeUndefined()
    await hook.unmount()
  }
})

test('scanning again after a cancelled session does not see the old reason', async () => {
  // Turns scanning off when a session ended, as the README recommends.
  function useScanScreen() {
    const [isScanning, setIsScanning] = useState(false)
    const session = useNfcReaderSession(options, () => {}, { enabled: isScanning })
    useEffect(() => {
      if (isScanning && session.invalidationReason !== undefined) setIsScanning(false)
    }, [isScanning, session.invalidationReason])
    return { ...session, isScanning, scan: () => setIsScanning(true) }
  }
  const cancelled = mockReaderSession()
  const screen = await renderHook(useScanScreen, {})
  await act(async () => screen.current.scan())
  await act(async () => cancelled.invalidate(NfcSessionInvalidationReason.UserCanceled, 'cancelled'))
  expect(screen.current.isScanning).toBe(false)
  expect(screen.current.invalidationReason).toBe(NfcSessionInvalidationReason.UserCanceled)

  const next = mockReaderSession()
  await act(async () => screen.current.scan())
  expect(next.start).toHaveBeenCalledTimes(1)
  expect(next.stop).not.toHaveBeenCalled()
  expect(screen.current.isActive).toBe(true)
  await screen.unmount()
})

test('showing a hidden Activity again starts a session without the old failure', async () => {
  let current: NfcReaderSessionStatus | undefined
  function Screen() {
    current = useNfcReaderSession(options, () => {}, { enabled: true })
    return null
  }
  const root = createRoot()
  const show = (mode: 'visible' | 'hidden') =>
    act(async () =>
      root.render(
        <Activity mode={mode}>
          <Screen />
        </Activity>,
      ),
    )
  const ended = mockReaderSession()
  await show('visible')
  await act(async () => ended.invalidate(NfcSessionInvalidationReason.Timeout, 'ended'))
  expect(current?.invalidationReason).toBe(NfcSessionInvalidationReason.Timeout)

  await show('hidden')
  const next = mockReaderSession()
  await show('visible')
  expect(next.start).toHaveBeenCalledTimes(1)
  expect(current?.isActive).toBe(true)
  expect(current?.error).toBeUndefined()
  expect(current?.invalidationReason).toBeUndefined()
  await act(async () => root.unmount())
})

test('a session that fails to start reports its error and no reason', async () => {
  const error = new Error('[nitro-nfc:not-enabled] NFC is turned off.')
  mockReaderSession(() => Promise.reject(error))
  const hook = await renderSession({ options, onTag: mock(), enabled: true })
  expect(hook.current.isActive).toBe(false)
  expect(hook.current.error).toBe(error)
  expect(hook.current.invalidationReason).toBeUndefined()
  await hook.unmount()
})

test('queued callbacks after cleanup or invalidation do not reach the hook consumer', async () => {
  for (const invalidate of [false, true]) {
    const session = mockReaderSession()
    const onTag = mock()
    const hook = await renderSession({ options, onTag, enabled: true })
    session.discover(tag)
    if (invalidate) await act(async () => session.invalidate(NfcSessionInvalidationReason.UserCanceled, 'ended'))
    else await hook.unmount()
    session.discover(tag)
    expect(onTag).toHaveBeenCalledTimes(1)
    if (invalidate) await hook.unmount()
  }
})
