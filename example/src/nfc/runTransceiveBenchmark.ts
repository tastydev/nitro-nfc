import { Nfc, withTechnology, type NfcIoTiming, type NfcTag, type NfcTransceiver } from 'nitro-nfc'
import { spacedHex } from './tagInfo'

interface BenchmarkTarget {
  name: string
  /** What one exchange is called: an APDU for ISO-DEP cards, a frame otherwise. */
  unit: 'APDU' | 'frame'
  transceiver: NfcTransceiver
  /** A harmless read-only command the tag answers. */
  frame: ArrayBuffer
}

const bytes = (value: string) => Uint8Array.fromHex(value).buffer

/** Picks a read-only command for the tag's most specific technology. */
function findTarget(tag: NfcTag): BenchmarkTarget | undefined {
  const isoDep = tag.getIsoDep()
  // SELECT the master file by file identifier; every ISO 7816 card answers with a status word. iOS checks only
  // SELECT by application name against the Info.plist, so this works on both platforms.
  if (isoDep !== undefined) {
    return { name: 'IsoDep SELECT MF', unit: 'APDU', transceiver: isoDep, frame: bytes('00a4000c023f00') }
  }
  const ultralight = tag.getMifareUltralight()
  if (ultralight !== undefined) {
    return { name: 'Ultralight READ page 0', unit: 'frame', transceiver: ultralight, frame: bytes('3000') }
  }
  const nfcV = tag.getNfcV()
  if (nfcV !== undefined)
    return { name: 'ISO 15693 READ block 0', unit: 'frame', transceiver: nfcV, frame: bytes('022000') }
  const nfcF = tag.getNfcF()
  // FeliCa polling for any system code, without the length byte.
  if (nfcF !== undefined)
    return { name: 'FeliCa polling', unit: 'frame', transceiver: nfcF, frame: bytes('00ffff0100') }
  return undefined
}

/** The command the benchmark would send to this tag, such as `Ultralight READ page 0`, or `undefined` without one. */
export function describeBenchmarkTarget(tag: NfcTag): string | undefined {
  return findTarget(tag)?.name
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const average = (values: number[]) => (values.length === 0 ? 0 : sum(values) / values.length)

/** The average, minimum and maximum of a set of timings, in milliseconds. */
export interface TimingStats {
  average: number
  minimum: number
  maximum: number
}

/** `undefined` when nothing was measured, such as when no timing event arrived. */
function stats(values: number[]): TimingStats | undefined {
  if (values.length === 0) return undefined
  return { average: average(values), minimum: Math.min(...values), maximum: Math.max(...values) }
}

/** Relative change in elapsed time, negative when batching is faster. */
export function formatBatchDelta(savedPercent: number): string {
  const magnitude = Math.abs(savedPercent).toFixed(0)
  if (magnitude === '0') return '0%'
  return `${(savedPercent > 0 ? '−' : '+') + magnitude}%`
}

let nextRun = 0

/** Collect only this run's calls, even if delivery is delayed or out of order. */
function collectTimings(technology: NfcTransceiver['technology'], iterations: number) {
  const prefix = `benchmark-${++nextRun}-`
  const id = (index: number) => prefix + index
  const expected = new Set(Array.from({ length: iterations + 1 }, (_, index) => id(index)))
  const received = new Map<string, NfcIoTiming>()
  let complete: (() => void) | undefined
  const subscription = Nfc.addOnIoTimingListener((timing) => {
    const key = timing.timingId
    if (!key || !expected.has(key) || timing.technology !== technology || !timing.succeeded) return
    const batch = key === id(iterations)
    if (timing.operation !== (batch ? 'transceiveMany' : 'transceive')) return
    if (timing.frameDurationsMs.length !== (batch ? iterations : 1)) return
    received.set(key, timing)
    if (received.size === expected.size) complete?.()
  })
  async function read() {
    if (received.size !== expected.size) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Incomplete NFC benchmark timings.')), 2000)
        complete = () => {
          clearTimeout(timer)
          resolve()
        }
      })
    }
    const samples = Array.from(expected, (key) => {
      const timing = received.get(key)
      if (!timing) throw new Error(`Missing NFC timing for ${key}`)
      return timing
    })
    const batch = samples.pop()
    if (!batch) throw new Error('Missing batch timing.')
    return { sequentialTimings: samples, batch }
  }
  return { id, read, remove: () => subscription.remove() }
}

/** The timings of one benchmark run, in milliseconds. */
export interface BenchmarkResult {
  /** The command that was sent, such as `Ultralight READ page 0`. */
  targetName: string
  /** The frame as spaced hex, such as `30 00`. */
  frameHex: string
  /** What one exchange is called: an APDU for ISO-DEP cards, a frame otherwise. */
  unit: 'APDU' | 'frame'
  iterations: number
  /** JavaScript time for all `transceive` calls one by one. */
  sequentialTotalMs: number
  /** Radio time of those calls, from `Nfc.addOnIoTimingListener`. */
  sequentialRadioMs: number
  /** JavaScript time of the one `transceiveMany` call. */
  batchTotalMs: number
  /** Radio time of the batched frames. */
  batchRadioMs: number
  /** JavaScript round trip of each `transceive` call. */
  roundTrip: TimingStats | undefined
  /** Radio time of each frame sent one by one. */
  sequentialRadio: TimingStats | undefined
  /** How long each `transceive` call waited before the NFC thread started it. */
  sequentialQueue: TimingStats | undefined
  /** How long each `transceive` call ran on the NFC thread: radio time plus native processing. */
  sequentialThread: TimingStats | undefined
  /** Radio time of each batched frame. */
  batchRadio: TimingStats | undefined
  /** How long the `transceiveMany` call waited before the NFC thread started it. */
  batchQueuedMs: number
  /** How long the `transceiveMany` call ran on the NFC thread, for all frames. */
  batchThreadMs: number
  /** Average JavaScript ↔ native cost of one `transceive` call: round trip minus queue and NFC thread time. */
  overheadPerCallMs: number
  savedMs: number
  /** `savedMs` as a share of `sequentialTotalMs`, negative when batching was slower. */
  savedPercent: number
}

/**
 * Measures the same frame sent `iterations` times one by one with `transceive`, then once batched with
 * `transceiveMany`. Measures end-to-end savings separately from estimated bridge overhead.
 * Rejects when the tag offers no technology with raw transceive.
 */
export async function runTransceiveBenchmark(tag: NfcTag, iterations: number): Promise<BenchmarkResult> {
  const target = findTarget(tag)
  if (target === undefined) throw new Error('No raw transceive technology to benchmark on this tag.')
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 256) throw new Error('Expected 1–256 iterations.')
  const timings = collectTimings(target.transceiver.technology, iterations)
  try {
    return await withTechnology(target.transceiver, async (transceiver) => {
      // Warm up the connection and timeout before measuring.
      await transceiver.transceive(target.frame)

      const roundTrips: number[] = []
      for (let index = 0; index < iterations; index++) {
        const startedAt = performance.now()
        await transceiver.transceive(target.frame, timings.id(index))
        roundTrips.push(performance.now() - startedAt)
      }
      const batchStartedAt = performance.now()
      await transceiver.transceiveMany(
        Array.from({ length: iterations }, () => target.frame),
        timings.id(iterations),
      )
      const batchTotalMs = performance.now() - batchStartedAt
      const { sequentialTimings, batch } = await timings.read()
      const sequentialRadio = sequentialTimings.flatMap((timing) => timing.frameDurationsMs)

      const sequentialTotalMs = sum(roundTrips)
      const savedMs = sequentialTotalMs - batchTotalMs
      return {
        targetName: target.name,
        frameHex: spacedHex(target.frame),
        unit: target.unit,
        iterations,
        sequentialTotalMs,
        sequentialRadioMs: sum(sequentialRadio),
        batchTotalMs,
        batchRadioMs: sum(batch.frameDurationsMs),
        roundTrip: stats(roundTrips),
        sequentialRadio: stats(sequentialRadio),
        sequentialQueue: stats(sequentialTimings.map((timing) => timing.queuedMs)),
        sequentialThread: stats(sequentialTimings.map((timing) => timing.durationMs)),
        batchRadio: stats(batch.frameDurationsMs),
        batchQueuedMs: batch.queuedMs,
        batchThreadMs: batch.durationMs,
        overheadPerCallMs:
          average(roundTrips) - average(sequentialTimings.map((timing) => timing.queuedMs + timing.durationMs)),
        savedMs,
        savedPercent: sequentialTotalMs === 0 ? 0 : (savedMs / sequentialTotalMs) * 100,
      }
    })
  } finally {
    timings.remove()
  }
}
