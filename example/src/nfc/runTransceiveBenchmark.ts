import { Nfc, withTechnology, type NfcIoTiming, type NfcTag, type NfcTransceiver } from 'nitro-nfc'

interface BenchmarkTarget {
  name: string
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
  if (isoDep !== undefined) return { name: 'IsoDep SELECT MF', transceiver: isoDep, frame: bytes('00a4000c023f00') }
  const ultralight = tag.getMifareUltralight()
  if (ultralight !== undefined) return { name: 'Ultralight READ page 0', transceiver: ultralight, frame: bytes('3000') }
  const nfcV = tag.getNfcV()
  if (nfcV !== undefined) return { name: 'ISO 15693 READ block 0', transceiver: nfcV, frame: bytes('022000') }
  const nfcF = tag.getNfcF()
  // FeliCa polling for any system code, without the length byte.
  if (nfcF !== undefined) return { name: 'FeliCa polling', transceiver: nfcF, frame: bytes('00ffff0100') }
  return undefined
}

function stats(values: number[]): string {
  if (values.length === 0) return 'n/a'
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  const minimum = Math.min(...values)
  const maximum = Math.max(...values)
  return `avg ${average.toFixed(2)} ms (min ${minimum.toFixed(2)}, max ${maximum.toFixed(2)})`
}

const average = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length

/** Lets timing events posted after the last await reach JavaScript. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 50))

/**
 * Measures the same frame sent `iterations` times one by one with `transceive`, then once batched with
 * `transceiveMany`. Compares the JavaScript round trip with the native radio time from
 * `Nfc.addOnIoTimingListener`, so the difference is the JavaScript ↔ native overhead batching removes.
 */
export async function runTransceiveBenchmark(tag: NfcTag, iterations: number): Promise<string[]> {
  const target = findTarget(tag)
  if (target === undefined) return ['No raw transceive technology to benchmark on this tag.']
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
      const sequentialRadio = timings
        .filter((timing) => timing.operation === 'transceive')
        .flatMap((timing) => timing.frameDurationsMs)
      const sequentialQueue = timings
        .filter((timing) => timing.operation === 'transceive')
        .map((timing) => timing.queuedMs)
      timings.length = 0

      const batchStartedAt = performance.now()
      await transceiver.transceiveMany(Array.from({ length: iterations }, () => target.frame))
      const batchTotal = performance.now() - batchStartedAt
      await settle()
      const batch = timings.find((timing) => timing.operation === 'transceiveMany')
      const batchRadio = batch?.frameDurationsMs ?? []

      const sequentialTotal = roundTrips.reduce((sum, value) => sum + value, 0)
      const overhead = average(roundTrips) - average(sequentialRadio)
      const saved = sequentialTotal - batchTotal
      return [
        `  ${target.name} ×${iterations}`,
        `  transceive one by one: total ${sequentialTotal.toFixed(1)} ms`,
        `    JS round trip ${stats(roundTrips)}`,
        `    radio ${stats(sequentialRadio)}, queued ${stats(sequentialQueue)}`,
        `    JS ↔ native overhead ≈ ${overhead.toFixed(2)} ms per call`,
        `  transceiveMany batch: total ${batchTotal.toFixed(1)} ms (${(batchTotal / iterations).toFixed(2)} ms per frame)`,
        `    radio ${stats(batchRadio)}, on NFC thread ${batch === undefined ? 'n/a' : `${batch.durationMs.toFixed(1)} ms`}`,
        `  Batching saved ${saved.toFixed(1)} ms (${((saved / sequentialTotal) * 100).toFixed(0)}%)`,
      ]
    })
  } finally {
    subscription.remove()
  }
}
