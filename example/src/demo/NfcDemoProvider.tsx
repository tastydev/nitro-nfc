import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  getNfcErrorCode,
  Nfc,
  NfcSessionInvalidationReason,
  useNfcAdapterState,
  useNfcReaderSession,
  withNfcTag,
  type MifareUltralightVersion,
  type NdefMessage,
  type NfcAdapterStatus,
  type NfcTag,
  type NfcTechnology,
} from 'nitro-nfc'
import { describeNdefRecord } from '../nfc/describeNdefRecord'
import { formatBatchDelta, runTransceiveBenchmark, type BenchmarkResult } from '../nfc/runTransceiveBenchmark'
import { clockTime, compactHex, describeUid, technologyNames } from '../nfc/tagInfo'
import type { PageDump } from '../nfc/tagTools'
import { errorEvent, errorMessage, timingEvent, type ActivityEvent, type NewActivityEvent } from './activity'
import {
  defaultReaderSettings,
  isIOS,
  summarizeSettings,
  toSessionOptions,
  type ReaderSettings,
} from './readerSettings'

const MAX_EVENTS = 150

/** The tools the tag inspector offers. */
export type ToolId = 'version' | 'pages' | 'write' | 'benchmark' | 'ignore' | 'isoDep' | 'nfcV' | 'classic'

export type ToolStatus = { state: 'running' } | { state: 'done' | 'failed'; text: string }

/** The last tag and what the tools learned about it. */
export interface TagSnapshot {
  tag: NfcTag
  /** The id as compact hex. Empty for tags without an id. */
  idHex: string
  discoveredAt: Date
  /** The NDEF message as discovered, or as this app last wrote it. */
  message: NdefMessage | undefined
  version?: MifareUltralightVersion
  pages?: PageDump
  tools: Partial<Record<ToolId, ToolStatus>>
}

/** A radio operation on a tag, run by {@linkcode NfcDemo.runOnTag}. */
export interface TagAction<Result> {
  /** Names the action in the activity feed, such as `IsoDep SELECT`. */
  label: string
  /** The `nitro-nfc` call behind it, for the API lens. */
  api: string
  /** On iOS, reads NDEF on discovery, so the scanned tag offers it. */
  needsNdef?: boolean
  /** On iOS, skips scanned tags without this technology. */
  technology?: NfcTechnology
  run: (tag: NfcTag) => Promise<Result>
  /** Describes a success in the activity feed. */
  done: (result: Result) => { title: string; detail?: string }
}

export type TagActionResult<Result> = { ok: true; value: Result } | { ok: false; error: unknown }

interface BenchmarkState {
  result: BenchmarkResult | undefined
  isRunning: boolean
}

interface NfcDemo {
  adapter: NfcAdapterStatus
  settings: ReaderSettings
  updateSettings: (changes: Partial<ReaderSettings>) => void
  /** Whether the user turned scanning on. The reader also needs NFC to be on. */
  isScanning: boolean
  toggleScanning: () => void
  isReaderActive: boolean
  snapshot: TagSnapshot | undefined
  isCurrentTag: (tag: NfcTag) => boolean
  updateSnapshot: (update: (snapshot: TagSnapshot) => TagSnapshot) => void
  /** On iOS every action scans its own tag. On Android it runs on the last tag, so one must have been scanned. */
  canRunOnTag: boolean
  /**
   * On iOS, opens the system sheet and runs the action on the tag the user holds up (`withNfcTag`). On Android,
   * where the reader stays armed, runs it on the last tag. Logs the outcome.
   */
  runOnTag: <Result>(action: TagAction<Result>) => Promise<TagActionResult<Result>>
  isTimingEnabled: boolean
  setTimingEnabled: (isEnabled: boolean) => void
  benchmarkIterations: number
  setBenchmarkIterations: (iterations: number) => void
  benchmark: BenchmarkState
  runBenchmark: () => Promise<TagActionResult<BenchmarkResult>>
}

interface Activity {
  events: ActivityEvent[]
  log: (event: NewActivityEvent) => void
  clear: () => void
}

const NfcDemoContext = createContext<NfcDemo | undefined>(undefined)
const ActivityContext = createContext<Activity | undefined>(undefined)

export function useNfcDemo(): NfcDemo {
  const demo = use(NfcDemoContext)
  if (demo === undefined) throw new Error('useNfcDemo needs an NfcDemoProvider.')
  return demo
}

export function useActivity(): Activity {
  const activity = use(ActivityContext)
  if (activity === undefined) throw new Error('useActivity needs an NfcDemoProvider.')
  return activity
}

function describeSessionEnd(reason: NfcSessionInvalidationReason | undefined): string {
  switch (reason) {
    case NfcSessionInvalidationReason.UserCanceled:
      return 'Scanning cancelled'
    case NfcSessionInvalidationReason.Timeout:
      return 'Scanning timed out'
    default:
      return 'Reader closed'
  }
}

function summarizeMessage(message: NdefMessage): string {
  return message.records.map(describeNdefRecord).join(' · ')
}

/** Owns the reader session, the last tag, the reader options and the activity feed that every tab shares. */
export function NfcDemoProvider({ children }: { children: ReactNode }) {
  const adapter = useNfcAdapterState()
  const [settings, setSettings] = useState(defaultReaderSettings)
  const [isScanning, setIsScanning] = useState(false)
  const latestTag = useRef<NfcTag | undefined>(undefined)
  const isCurrentTag = useCallback((tag: NfcTag) => latestTag.current === tag, [])
  const [snapshot, setSnapshot] = useState<TagSnapshot | undefined>(undefined)
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [isTimingEnabled, setTimingEnabled] = useState(false)
  const [benchmarkIterations, setBenchmarkIterations] = useState(50)
  const [benchmark, setBenchmark] = useState<BenchmarkState>({ result: undefined, isRunning: false })
  const sessionOptions = useMemo(() => toSessionOptions(settings), [settings])

  const nextEventId = useRef(0)
  const log = useCallback((event: NewActivityEvent) => {
    const id = nextEventId.current++
    setEvents((previous) => [{ ...event, id, time: clockTime(new Date()) }, ...previous].slice(0, MAX_EVENTS))
  }, [])
  const clear = useCallback(() => setEvents([]), [])

  /**
   * Makes `tag` the last tag. A new discovery of the same tag keeps only what GET_VERSION found, since the chip
   * cannot change. A tag scanned again by an iOS action keeps everything.
   */
  const adoptTag = useCallback((tag: NfcTag, isNewDiscovery: boolean, message?: NdefMessage) => {
    latestTag.current = tag
    setSnapshot((previous) => {
      const idHex = compactHex(tag.id)
      const isSameTag = previous !== undefined && idHex !== '' && previous.idHex === idHex
      if (isSameTag && !isNewDiscovery) return { ...previous, tag }
      const version = isSameTag ? previous.version : undefined
      const versionStatus = isSameTag ? previous.tools.version : undefined
      return {
        tag,
        idHex,
        discoveredAt: new Date(),
        message: message ?? tag.getNdef()?.cachedMessage,
        version,
        tools: versionStatus === undefined ? {} : { version: versionStatus },
      }
    })
  }, [])

  const updateSnapshot = useCallback((update: (current: TagSnapshot) => TagSnapshot) => {
    setSnapshot((previous) => (previous === undefined ? previous : update(previous)))
  }, [])

  // iOS stops polling after each tag; the scan loop shows the tag in the sheet and scans for the next one.
  const scanNextRef = useRef<(summary: string) => void>(() => undefined)

  const onTag = useCallback(
    (tag: NfcTag) => {
      adoptTag(tag, true)
      const cached = tag.getNdef()?.cachedMessage
      const records =
        cached === undefined ? '' : ` · ${cached.records.length} NDEF record${cached.records.length === 1 ? '' : 's'}`
      log({
        kind: 'tag',
        icon: 'tag',
        title: 'Tag discovered',
        detail: `${describeUid(tag)} · ${technologyNames(tag).join(', ')}${records}`,
        api: 'useNfcReaderSession(options, onTag)',
      })
      if (isIOS) scanNextRef.current(`Read ${describeUid(tag)}. Hold the next tag.`)
    },
    [adoptTag, log],
  )

  const session = useNfcReaderSession(sessionOptions, onTag, { enabled: isScanning && adapter.isEnabled })
  const { restartPolling, setAlertMessage } = session
  useEffect(() => {
    scanNextRef.current = (summary) => {
      setAlertMessage(summary)
      restartPolling()
    }
  }, [restartPolling, setAlertMessage])

  const settingsRef = useRef(settings)
  useEffect(() => {
    settingsRef.current = settings
  })
  const wasActive = useRef(false)
  useEffect(() => {
    if (session.isActive === wasActive.current) return
    wasActive.current = session.isActive
    if (session.isActive) {
      log({
        kind: 'system',
        icon: 'scan',
        title: 'Reader armed',
        detail: summarizeSettings(settingsRef.current).join(' · '),
        api: 'NfcReaderSession.start()',
      })
    } else if (session.error === undefined) {
      log({ kind: 'system', icon: 'scan', title: 'Reader off', api: 'NfcReaderSession.stop()' })
    }
  }, [session.isActive, session.error, log])

  // A session that ended on its own, such as when the user cancelled the iOS sheet, turns scanning off, so a
  // later option change does not open a new sheet.
  useEffect(() => {
    if (session.error === undefined) return
    setIsScanning(false)
    const code = getNfcErrorCode(session.error)
    if (code === 'session-invalidated') {
      log({
        kind: 'system',
        icon: 'scan',
        title: describeSessionEnd(session.invalidationReason),
        code,
        detail: errorMessage(session.error),
        api: 'NfcReaderSession.addOnInvalidatedListener(listener)',
      })
    } else {
      log(errorEvent('Reader failed to start', session.error))
    }
  }, [session.error, session.invalidationReason, log])

  useEffect(() => {
    const launchMessage = Nfc.getLaunchMessage()
    if (launchMessage !== undefined) {
      log({
        kind: 'tag',
        icon: 'launch',
        title: 'App launched by a tag',
        detail: summarizeMessage(launchMessage),
        api: 'Nfc.getLaunchMessage()',
      })
      const launchTag = Nfc.getLaunchTag()
      if (launchTag !== undefined) adoptTag(launchTag, true, launchMessage)
      Nfc.clearLaunch()
    }
    const subscription = Nfc.addOnBackgroundNdefListener((message, tag) => {
      log({
        kind: 'tag',
        icon: 'inbox',
        title: 'Tag reached the app outside a session',
        detail: summarizeMessage(message),
        api: 'Nfc.addOnBackgroundNdefListener(listener)',
      })
      if (tag !== undefined) adoptTag(tag, true, message)
    })
    return () => subscription.remove()
  }, [adoptTag, log])

  useEffect(() => {
    if (!isTimingEnabled) return undefined
    const subscription = Nfc.addOnIoTimingListener((timing) => log(timingEvent(timing)))
    return () => subscription.remove()
  }, [isTimingEnabled, log])

  const lastTag = snapshot?.tag
  const runOnTag = useCallback(
    async <Result,>(action: TagAction<Result>): Promise<TagActionResult<Result>> => {
      try {
        let value: Result
        if (isIOS) {
          // The scanning sheet covers the app, so each action scans its own tag. NDEF-only sessions offer no other
          // technology, and skipping the NDEF check hides it, so each action asks for what it needs.
          const options = {
            ...sessionOptions,
            skipNdefCheck: action.needsNdef === true ? false : sessionOptions.skipNdefCheck,
            ndefOnly: action.needsNdef === true ? sessionOptions.ndefOnly : false,
          }
          value = await withNfcTag(
            options,
            (tag) => {
              adoptTag(tag, false)
              return action.run(tag)
            },
            { technology: action.technology },
          )
        } else {
          if (lastTag === undefined) throw new Error('Scan a tag first.')
          value = await action.run(lastTag)
        }
        log({ kind: 'action', icon: 'check', api: action.api, ...action.done(value) })
        return { ok: true, value }
      } catch (error) {
        log(errorEvent(`${action.label} failed`, error))
        return { ok: false, error }
      }
    },
    [adoptTag, lastTag, log, sessionOptions],
  )

  const runBenchmark = useCallback(async () => {
    const iterations = benchmarkIterations
    setBenchmark((previous) => ({ ...previous, isRunning: true }))
    const outcome = await runOnTag({
      label: 'Transceive benchmark',
      api: 'transceiver.transceiveMany(frames)',
      run: (tag) => runTransceiveBenchmark(tag, iterations),
      done: (result) => ({
        title: `Benchmarked ${result.targetName} ×${result.iterations}`,
        detail: [
          `per ${result.unit}: ${result.roundTrip?.average.toFixed(2) ?? 'n/a'} ms one by one`,
          `${(result.batchTotalMs / result.iterations).toFixed(2)} ms batched`,
          `radio ${result.sequentialRadio?.average.toFixed(2) ?? 'n/a'} ms`,
          `batched time ${formatBatchDelta(result.savedPercent)}`,
        ].join(' · '),
      }),
    })
    setBenchmark((previous) => ({ result: outcome.ok ? outcome.value : previous.result, isRunning: false }))
    return outcome
  }, [benchmarkIterations, runOnTag])

  const demo = useMemo<NfcDemo>(
    () => ({
      adapter,
      settings,
      updateSettings: (changes) => setSettings((previous) => ({ ...previous, ...changes })),
      isScanning,
      toggleScanning: () => setIsScanning((previous) => !previous),
      isReaderActive: session.isActive,
      snapshot,
      isCurrentTag,
      updateSnapshot,
      canRunOnTag: isIOS ? adapter.isSupported : snapshot !== undefined,
      runOnTag,
      isTimingEnabled,
      setTimingEnabled,
      benchmarkIterations,
      setBenchmarkIterations,
      benchmark,
      runBenchmark,
    }),
    [
      adapter,
      settings,
      isScanning,
      session.isActive,
      snapshot,
      isCurrentTag,
      updateSnapshot,
      runOnTag,
      isTimingEnabled,
      benchmarkIterations,
      benchmark,
      runBenchmark,
    ],
  )
  const activity = useMemo(() => ({ events, log, clear }), [events, log, clear])

  return (
    <ActivityContext value={activity}>
      <NfcDemoContext value={demo}>{children}</NfcDemoContext>
    </ActivityContext>
  )
}
