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

/** Lets timing events posted after the last await reach JavaScript. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 50))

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
  batchQueuedMs: number | undefined
  /** How long the `transceiveMany` call ran on the NFC thread, for all frames. */
  batchThreadMs: number | undefined
  /** Average JavaScript ↔ native cost of one `transceive` call: its round trip minus its radio time. */
  overheadPerCallMs: number
  savedMs: number
  /** `savedMs` as a share of `sequentialTotalMs`, from 0 to 100. */
  savedPercent: number
}

/**
 * Measures the same frame sent `iterations` times one by one with `transceive`, then once batched with
 * `transceiveMany`. Compares the JavaScript round trip with the native radio time from
 * `Nfc.addOnIoTimingListener`, so the difference is the JavaScript ↔ native overhead batching removes.
 * Rejects when the tag offers no technology with raw transceive.
 */
export async function runTransceiveBenchmark(tag: NfcTag, iterations: number): Promise<BenchmarkResult> {
  const target = findTarget(tag)
  if (target === undefined) throw new Error('No raw transceive technology to benchmark on this tag.')
  const timings: NfcIoTiming[] = []
  const subscription = Nfc.addOnIoTimingListener((timing) => timings.push(timing))
  try {
    return await withTechnology(target.transceiver, async (transceiver) => {
      // Warm up the connection and timeout before measuring.
      await transceiver.transceive(target.frame)
      await settle()
      timings.length = 0

      const roundTrips: number[] = []
      for (let index = 0; index < iterations; index++) {
        const startedAt = performance.now()
        await transceiver.transceive(target.frame)
        roundTrips.push(performance.now() - startedAt)
      }
      await settle()
      const sequentialTimings = timings.filter((timing) => timing.operation === 'transceive')
      const sequentialRadio = sequentialTimings.flatMap((timing) => timing.frameDurationsMs)
      timings.length = 0

      const batchStartedAt = performance.now()
      await transceiver.transceiveMany(Array.from({ length: iterations }, () => target.frame))
      const batchTotalMs = performance.now() - batchStartedAt
      await settle()
      const batch = timings.find((timing) => timing.operation === 'transceiveMany')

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
        batchRadioMs: sum(batch?.frameDurationsMs ?? []),
        roundTrip: stats(roundTrips),
        sequentialRadio: stats(sequentialRadio),
        sequentialQueue: stats(sequentialTimings.map((timing) => timing.queuedMs)),
        sequentialThread: stats(sequentialTimings.map((timing) => timing.durationMs)),
        batchRadio: stats(batch?.frameDurationsMs ?? []),
        batchQueuedMs: batch?.queuedMs,
        batchThreadMs: batch?.durationMs,
        overheadPerCallMs: average(roundTrips) - average(sequentialRadio),
        savedMs,
        savedPercent: sequentialTotalMs === 0 ? 0 : (savedMs / sequentialTotalMs) * 100,
      }
    })
  } finally {
    subscription.remove()
  }
}
