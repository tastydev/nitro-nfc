import { expect, mock, test } from 'bun:test'
import { nfcErrorCodes } from '../packages/nitro-nfc/src/types/NfcErrorCode'
import { getNfcErrorCode } from '../packages/nitro-nfc/src/utils/getNfcErrorCode'
import { withTechnology } from '../packages/nitro-nfc/src/utils/withTechnology'

const createReaderSession = mock()
const addOnIoTimingListener = mock()
const cleanups = []
mock.module('../packages/nitro-nfc/src/specs/Nfc.nitro', () => ({ Nfc: { createReaderSession } }))
mock.module('nitro-nfc', () => ({ Nfc: { addOnIoTimingListener }, withTechnology }))
mock.module('../example/src/nfc/tagInfo', () => ({ spacedHex: () => '00' }))
mock.module('react', () => ({
  useEffect(effect) {
    const cleanup = effect()
    if (cleanup) cleanups.push(cleanup)
  },
  useCallback: (callback) => callback,
  useState: (initial) => [initial, mock()],
  useRef: (current) => ({ current }),
}))
const { withNfcTag } = await import('../packages/nitro-nfc/src/utils/withNfcTag')
const { useNfcReaderSession } = await import('../packages/nitro-nfc/src/hooks/useNfcReaderSession')
const { lockConfirmedTag } = await import('../example/src/nfc/lockConfirmation')
const { runTransceiveBenchmark, formatBatchDelta } = await import('../example/src/nfc/runTransceiveBenchmark')

function reader() {
  const session = {
    start: async () => {},
    stop: mock(),
    isActive: true,
    addOnTagDiscoveredListener: mock(() => ({ remove: mock() })),
    addOnInvalidatedListener: mock(() => ({ remove: mock() })),
  }
  createReaderSession.mockReturnValue(session)
  return session
}

test('one shot asks native discovery to filter and ignores duplicate deliveries', async () => {
  const session = reader()
  const operation = mock(async (tag) => tag)
  const result = withNfcTag({}, operation, { technology: 0 })
  expect(createReaderSession).toHaveBeenLastCalledWith({ requiredTechnology: 0 })
  const callback = session.addOnTagDiscoveredListener.mock.calls[0][0]
  callback('first')
  callback('second')
  expect(await result).toBe('first')
  expect(operation).toHaveBeenCalledTimes(1)
})

test('one shot forwards inherited session getters with the original receiver and filter', async () => {
  class Options {
    #poll = [1, 2]
    get technologies() {
      return this.#poll
    }
    get skipNdefCheck() {
      return false
    }
    get playPlatformSounds() {
      return true
    }
    get presenceCheckDelayMs() {
      return 120
    }
    get alertMessage() {
      return 'Scan'
    }
    get ndefOnly() {
      return false
    }
    get requiredTechnology() {
      return 1
    }
  }
  const session = reader()
  const options = new Options()
  const result = withNfcTag(options, async (tag) => tag, { technology: 0 })
  session.addOnTagDiscoveredListener.mock.calls[0][0]('tag')
  await result
  expect(createReaderSession).toHaveBeenLastCalledWith({
    technologies: [1, 2],
    skipNdefCheck: false,
    playPlatformSounds: true,
    presenceCheckDelayMs: 120,
    alertMessage: 'Scan',
    ndefOnly: false,
    requiredTechnology: 0,
  })
  expect(options.requiredTechnology).toBe(1)
})

test('the sheet only sees display-safe errors, caller receives original rejection', async () => {
  for (const failureMessage of [undefined, 'Try again']) {
    const session = reader()
    const error = new Error('private diagnostic')
    const result = withNfcTag(
      {},
      async () => {
        throw error
      },
      { failureMessage },
    )
    session.addOnTagDiscoveredListener.mock.calls[0][0]({})
    await expect(result).rejects.toBe(error)
    expect(session.stop).toHaveBeenCalledWith(failureMessage ?? 'NFC operation failed.')
  }
})

test('queued callbacks after cleanup or invalidation do not reach the hook consumer', () => {
  for (const invalidate of [false, true]) {
    const session = reader()
    const onTag = mock()
    useNfcReaderSession({}, onTag, { enabled: true })
    const callback = session.addOnTagDiscoveredListener.mock.calls[0][0]
    callback(1)
    if (invalidate) session.addOnInvalidatedListener.mock.calls[0][0](0, 'ended')
    else cleanups.pop()?.()
    callback(2)
    expect(onTag).toHaveBeenCalledTimes(1)
    if (invalidate) cleanups.pop()?.()
  }
})

test('a different discovery before or during connect cannot be locked', async () => {
  const a = { id: 1 }
  const b = { id: 1 }
  let current = a
  const confirmation = { target: a, expiresAt: 4000 }
  const handle = {
    connect: mock(async () => {
      current = b
    }),
    close: mock(async () => {}),
    canMakeReadOnly: true,
    makeReadOnly: mock(async () => true),
  }
  const lock = (tag) =>
    lockConfirmedTag(
      confirmation,
      tag,
      (candidate) => candidate === current,
      () => handle,
    )
  await expect(lock(b)).rejects.toThrow('Tag changed')
  expect(handle.connect).not.toHaveBeenCalled()
  await expect(lock(a)).rejects.toThrow('Tag changed')
  expect(handle.close).toHaveBeenCalledTimes(1)
  expect(handle.makeReadOnly).not.toHaveBeenCalled()
  current = a
  handle.connect.mockImplementation(async () => {})
  expect(await lock(a)).toBe(true)
  expect(handle.makeReadOnly).toHaveBeenCalledTimes(1)
})

test('elapsed time change distinguishes slower, equal and faster batches', () => {
  expect(formatBatchDelta(-15)).toBe('+15%')
  expect(formatBatchDelta(0)).toBe('0%')
  expect(formatBatchDelta(15)).toBe('−15%')
})

test('all declared error codes round trip and unknown codes stay unknown', () => {
  for (const code of nfcErrorCodes) expect(getNfcErrorCode(new Error(`[nitro-nfc:${code}]`))).toBe(code)
  expect(getNfcErrorCode('[nitro-nfc:other]')).toBeUndefined()
})

function benchmark(complete) {
  const remove = mock()
  let emit = mock()
  addOnIoTimingListener.mockImplementation((listener) => {
    emit = listener
    return { remove }
  })
  const ids = []
  const transceiver = {
    technology: 2,
    connect: async () => {},
    close: async () => {},
    async transceive(_, id) {
      if (id) ids.push(id)
    },
    async transceiveMany(_, timingId) {
      const timing = {
        technology: 2,
        operation: 'transceive',
        queuedMs: 2,
        durationMs: 3,
        succeeded: true,
        frameDurationsMs: [1],
      }
      emit({ ...timing, timingId: 'other', frameDurationsMs: [900] })
      emit({ ...timing, timingId: ids[1] })
      emit({ ...timing, timingId: ids[0] })
      emit({ ...timing, timingId, operation: 'transceiveMany', frameDurationsMs: [1] })
      if (complete)
        setTimeout(() => emit({ ...timing, timingId, operation: 'transceiveMany', frameDurationsMs: [1, 2] }), 65)
    },
  }
  return { remove, result: runTransceiveBenchmark({ getIsoDep: () => transceiver }, 2) }
}

test('benchmark correlates delayed samples and excludes queue and thread time', async () => {
  const { remove, result } = benchmark(true)
  const measurements = await result
  expect(measurements.sequentialRadioMs).toBe(2)
  expect(measurements.batchRadioMs).toBe(3)
  expect(measurements.overheadPerCallMs).toBeCloseTo(measurements.sequentialTotalMs / 2 - 5)
  expect(measurements.savedMs).toBe(measurements.sequentialTotalMs - measurements.batchTotalMs)
  expect(remove).toHaveBeenCalledTimes(1)
})

test('benchmark rejects incomplete samples and removes the listener', async () => {
  const { remove, result } = benchmark(false)
  await expect(result).rejects.toThrow('Incomplete')
  expect(remove).toHaveBeenCalledTimes(1)
})
