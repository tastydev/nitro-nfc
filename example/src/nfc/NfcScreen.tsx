import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  defaultNfcReaderSessionOptions,
  getNfcErrorCode,
  MifareClassicCodec,
  MifareClassicKeyType,
  Nfc,
  NdefCodec,
  NfcPollingTechnology,
  NfcTechnology,
  useNfcAdapterState,
  useNfcReaderSession,
  withNfcTag,
  withTechnology,
  type NdefMessage,
  type NfcIoTiming,
  type NfcReaderSessionOptions,
  type NfcTag,
} from 'nitro-nfc'
import { Platform } from 'nitro-ui-core'
import { ScrollView, ScrollViewContent, Text, useColorScheme, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { describeNdefRecord } from './describeNdefRecord'
import { NfcButton } from './NfcButton'
import { runCodecSelfTest } from './runCodecSelfTest'
import { runTransceiveBenchmark } from './runTransceiveBenchmark'

const MAX_LOG_LINES = 120
const BENCHMARK_ITERATION_PRESETS = [10, 50]
const LAUNCH_TAG_URI = 'https://nitronfc.example/nfc/demo'
const PPSE_NAME = '2PAY.SYS.DDF01'
const PRESENCE_DELAY_PRESETS: (number | undefined)[] = [undefined, 1000, 5000]
const DEFAULT_PRESENCE_DELAY_MS = 1000
const DEFAULT_ISODEP_TIMEOUT_MS = 5000
const POLLING_TECHNOLOGIES: { technology: NfcPollingTechnology; label: string }[] = [
  { technology: NfcPollingTechnology.NfcA, label: 'A' },
  { technology: NfcPollingTechnology.NfcB, label: 'B' },
  { technology: NfcPollingTechnology.NfcF, label: 'F' },
  { technology: NfcPollingTechnology.NfcV, label: 'V' },
]

// The iOS scanning sheet covers the app while a session runs, so on iOS each action scans its own tag.
const isIOS = Platform.OS === 'ios'
const ALERT_MESSAGE = 'Hold an NFC tag near the top of your iPhone.'

const hex = (buffer: ArrayBuffer) => new Uint8Array(buffer).toHex().toUpperCase()
// Tags from an iOS NDEF-only session have no id.
const describeId = (tag: NfcTag) => (tag.id.byteLength === 0 ? '(no id)' : hex(tag.id))

function describeMessage(message: NdefMessage): string[] {
  return message.records.map((record) => `  • ${describeNdefRecord(record)}`)
}

function describeTiming(timing: NfcIoTiming): string {
  const frames = timing.frameDurationsMs
  const frameText =
    frames.length === 0
      ? ''
      : `, ${frames.length} frame${frames.length === 1 ? '' : 's'} avg ${(frames.reduce((sum, value) => sum + value, 0) / frames.length).toFixed(2)} ms`
  const outcome = timing.succeeded ? '' : ' (failed)'
  return `⏱ ${NfcTechnology[timing.technology]}.${timing.operation}: queued ${timing.queuedMs.toFixed(2)} ms, ${timing.durationMs.toFixed(2)} ms on NFC thread${frameText}${outcome}`
}

// With "Skip NDEF check", the reader skips NDEF detection, so tags never report Ndef.
const NO_NDEF_MESSAGE =
  'This tag reports no NDEF. With "Skip NDEF check" on, the reader does not detect NDEF; turn it off and scan again.'

function describeError(error: unknown): string {
  const code = getNfcErrorCode(error)
  const message = error instanceof Error ? error.message : String(error)
  return code === undefined ? message : `${code}: ${message}`
}

/** A demo of `nitro-nfc`: reader-mode options, tag details and actions per technology. */
export function NfcScreen() {
  const colorScheme = useColorScheme()
  const textColor = colorScheme === 'dark' ? 'white' : 'black'
  const insets = useSafeAreaInsets()
  const adapter = useNfcAdapterState()
  const [isScanning, setIsScanning] = useState(false)
  const [technologies, setTechnologies] = useState(defaultNfcReaderSessionOptions.technologies)
  // On iOS the NDEF actions scan their own tag, so read NDEF on discovery there by default.
  const [skipNdefCheck, setSkipNdefCheck] = useState(!isIOS)
  const [playPlatformSounds, setPlayPlatformSounds] = useState(true)
  const [ndefOnly, setNdefOnly] = useState(false)
  const [presenceDelayIndex, setPresenceDelayIndex] = useState(
    PRESENCE_DELAY_PRESETS.indexOf(DEFAULT_PRESENCE_DELAY_MS),
  )
  const [isoDepTimeoutMs, setIsoDepTimeoutMs] = useState<number | undefined>(DEFAULT_ISODEP_TIMEOUT_MS)
  const [isTimingEnabled, setIsTimingEnabled] = useState(false)
  const [benchmarkPresetIndex, setBenchmarkPresetIndex] = useState(0)
  const [tag, setTag] = useState<NfcTag | undefined>(undefined)
  const [log, setLog] = useState<string[]>([])

  const append = useCallback((...lines: string[]) => {
    setLog((previous) => [...lines, ...previous].slice(0, MAX_LOG_LINES))
  }, [])

  useEffect(() => {
    if (!isTimingEnabled) return undefined
    const subscription = Nfc.addOnIoTimingListener((timing) => append(describeTiming(timing)))
    return () => subscription.remove()
  }, [isTimingEnabled, append])

  const options = useMemo<NfcReaderSessionOptions>(
    () => ({
      technologies,
      skipNdefCheck,
      playPlatformSounds,
      presenceCheckDelayMs: PRESENCE_DELAY_PRESETS[presenceDelayIndex],
      alertMessage: ALERT_MESSAGE,
      ndefOnly,
    }),
    [technologies, skipNdefCheck, playPlatformSounds, presenceDelayIndex, ndefOnly],
  )

  // iOS stops polling after each tag; the scan loop shows the tag in the sheet and scans for the next one.
  const scanNextRef = useRef<(summary: string) => void>(() => undefined)

  const onTag = useCallback(
    (discovered: NfcTag) => {
      setTag(discovered)
      const technologyNames = discovered.technologies.map((technology) => NfcTechnology[technology]).join(', ')
      const cached = discovered.getNdef()?.cachedMessage
      append(
        `Tag ${describeId(discovered)} [${technologyNames}]`,
        ...(cached === undefined ? [] : describeMessage(cached)),
      )
      if (isIOS) scanNextRef.current(`Read ${describeId(discovered)} [${technologyNames}]. Hold the next tag.`)
    },
    [append],
  )

  const session = useNfcReaderSession(options, onTag, { enabled: isScanning && adapter.isEnabled })
  // A session that ended on its own, such as when the user cancelled the iOS sheet, turns scanning off, so a later
  // option change does not open a new sheet.
  useEffect(() => {
    if (session.error !== undefined) setIsScanning(false)
  }, [session.error])
  const { restartPolling, setAlertMessage } = session
  useEffect(() => {
    scanNextRef.current = (summary) => {
      setAlertMessage(summary)
      restartPolling()
    }
  }, [restartPolling, setAlertMessage])

  useEffect(() => {
    const launchMessage = Nfc.getLaunchMessage()
    if (launchMessage !== undefined) {
      append('Launched by a tag:', ...describeMessage(launchMessage))
      const launchTag = Nfc.getLaunchTag()
      if (launchTag !== undefined) setTag(launchTag)
      Nfc.clearLaunch()
    }
    const subscription = Nfc.addOnBackgroundNdefListener((message, backgroundTag) => {
      append('Tag reached the app outside a session:', ...describeMessage(message))
      if (backgroundTag !== undefined) setTag(backgroundTag)
    })
    return () => subscription.remove()
  }, [append])

  const run = useCallback(
    (label: string, action: (current: NfcTag) => Promise<string[]>) => {
      const onDone = (lines: string[]) => append(`${label}: done`, ...lines)
      const onError = (error: unknown) => append(`${label} failed: ${describeError(error)}`)
      if (isIOS) {
        // Opens the sheet, runs the action on the tag the user holds up, and closes the sheet again.
        withNfcTag(options, (current) => {
          setTag(current)
          return action(current)
        }).then(onDone, onError)
        return
      }
      if (tag === undefined) {
        append(`${label}: scan a tag first.`)
        return
      }
      action(tag).then(onDone, onError)
    },
    [append, options, tag],
  )
  const canRun = isIOS || tag !== undefined

  const writeText = () =>
    run('Write text', async (current) => {
      const ndef = current.getNdef()
      if (ndef === undefined) return [NO_NDEF_MESSAGE]
      const record = NdefCodec.createTextRecord(
        `Hello from NitroNfcExample at ${new Date().toLocaleTimeString()}`,
        'en',
      )
      await withTechnology(ndef, (handle) => handle.writeMessage({ records: [record] }))
      return [`  • ${describeNdefRecord(record)}`]
    })

  const writeLaunchTag = () =>
    run('Write launch tag', async (current) => {
      const ndef = current.getNdef()
      if (ndef === undefined) return [NO_NDEF_MESSAGE]
      // The URI alone launches the app: the Android manifest's NDEF_DISCOVERED filter matches it. An Android
      // Application Record would need the application ID, which each developer sets in local.properties.
      const records = [NdefCodec.createUriRecord(LAUNCH_TAG_URI)]
      await withTechnology(ndef, (handle) => handle.writeMessage({ records }))
      return records.map((record) => `  • ${describeNdefRecord(record)}`)
    })

  const readUltralight = () =>
    run('Ultralight', async (current) => {
      const ultralight = current.getMifareUltralight()
      if (ultralight === undefined) return ['Not a MIFARE Ultralight or NTAG tag.']
      return withTechnology(ultralight, async (handle) => {
        const lines: string[] = []
        try {
          const version = await handle.getVersion()
          lines.push(
            `  GET_VERSION product type 0x${version.productType.toString(16)}, storage 0x${version.storageSize.toString(16)}`,
          )
        } catch (error) {
          lines.push(`  GET_VERSION unsupported (${describeError(error)})`)
          // iOS cannot wake a tag that rejected a command; it answers nothing more until it is discovered again.
          if (isIOS) return lines
        }
        const started = performance.now()
        const pages = await handle.readPageRange(0, 16)
        lines.push(`  Pages 0–15 in ${Math.round(performance.now() - started)} ms: ${hex(pages)}`)
        return lines
      })
    })

  const selectApplication = () =>
    run('IsoDep SELECT', async (current) => {
      const isoDep = current.getIsoDep()
      if (isoDep === undefined) return ['Not an ISO-DEP card.']
      return withTechnology(isoDep, async (handle) => {
        if (isoDepTimeoutMs !== undefined) await handle.setTimeout(isoDepTimeoutMs)
        // iOS reserves payment applications such as the PPSE, so there select the application iOS selected on
        // discovery, which the Info.plist lists.
        const aid = handle.initialSelectedAid
        const name = aid === undefined ? new TextEncoder().encode(PPSE_NAME).buffer : Uint8Array.fromHex(aid).buffer
        const response = await handle.sendApdu({ cla: 0x00, ins: 0xa4, p1: 0x04, p2: 0x00, data: name, le: 256 })
        return [
          `  ${aid ?? PPSE_NAME}: SW ${response.statusWord.toString(16).toUpperCase()}, timeout ${handle.timeout} ms`,
          `  ${hex(response.data)}`,
        ]
      })
    })

  const readNfcV = () =>
    run('NfcV system info', async (current) => {
      const nfcV = current.getNfcV()
      if (nfcV === undefined) return ['Not an ISO 15693 tag.']
      return withTechnology(nfcV, async (handle) => {
        const info = await handle.getSystemInfo()
        return [
          `  Manufacturer 0x${handle.icManufacturerCode.toString(16)}, ${info.blockCount ?? '?'} blocks of ${info.blockSize ?? '?'} bytes`,
        ]
      })
    })

  const readClassicSector = () =>
    run('MIFARE Classic sector 0', async (current) => {
      const classic = current.getMifareClassic()
      if (classic === undefined) return ['Not a MIFARE Classic card, or this phone cannot read it.']
      return withTechnology(classic, async (handle) => {
        const defaultKey = Uint8Array.fromHex('ffffffffffff').buffer
        const sector = new Uint8Array(await handle.readSector(0, defaultKey, MifareClassicKeyType.A))
        const trailer = MifareClassicCodec.decodeSectorTrailer(sector.slice(sector.length - 16).buffer)
        const access = trailer === undefined ? 'inconsistent access bits' : JSON.stringify(trailer.access)
        return [`  ${hex(sector.buffer)}`, `  Access conditions: ${access}`]
      })
    })

  const ignoreUntilRemoved = () => {
    if (tag === undefined) {
      append('Ignore: scan a tag first.')
      return
    }
    const accepted = tag.ignoreUntilRemoved(1000, () => append('Tag removed.'))
    append(accepted ? 'Ignoring the tag until it is removed.' : 'Ignoring tags is not supported here.')
  }

  const benchmarkIterations = BENCHMARK_ITERATION_PRESETS[benchmarkPresetIndex] ?? 10
  const benchmark = () => run('Transceive benchmark', (current) => runTransceiveBenchmark(current, benchmarkIterations))

  const selfTest = () => append(...runCodecSelfTest(tag?.getNdef()?.cachedMessage))

  const toggleTechnology = (technology: NfcPollingTechnology) => {
    setTechnologies((previous) =>
      previous.includes(technology) ? previous.filter((item) => item !== technology) : [...previous, technology],
    )
  }

  const antenna = Nfc.getAntennaInfo()
  const antennaText =
    antenna === undefined
      ? 'Antenna position: unknown'
      : `Antenna at ${antenna.antennas.map((position) => `(${position.x}, ${position.y}) mm`).join(', ')} on a ${antenna.deviceWidth}×${antenna.deviceHeight} mm device`
  const presenceDelay = PRESENCE_DELAY_PRESETS[presenceDelayIndex]
  const sessionText =
    session.error !== undefined
      ? `Session error: ${describeError(session.error)}`
      : session.isActive
        ? 'Reader armed: hold a tag to the phone.'
        : 'Reader off.'

  return (
    <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
      {/* With contentInsetAdjustmentBehavior="never", the content pads for the safe area itself, including the tab bar. */}
      <ScrollViewContent
        layout={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          gap: 12,
        }}
      >
        <Text fontSize={22} fontWeight="semibold" color={textColor}>
          NFC
        </Text>
        <Text color={textColor}>
          {adapter.isSupported ? (adapter.isEnabled ? 'NFC is on.' : 'NFC is off.') : 'This device has no NFC.'}
        </Text>
        <Text color={0x888888ff}>{antennaText}</Text>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <NfcButton
            title={isScanning ? 'Stop scanning' : 'Start scanning'}
            onPress={() => setIsScanning((value) => !value)}
            disabled={!adapter.isEnabled}
          />
          {isIOS ? null : <NfcButton title="Open NFC settings" onPress={() => Nfc.openSettings()} />}
        </View>
        <Text color={textColor}>{sessionText}</Text>

        <Text fontWeight="semibold" color={textColor}>
          Reader options (apply on the next start)
        </Text>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {POLLING_TECHNOLOGIES.map(({ technology, label }) => (
            <NfcButton
              key={label}
              title={`${technologies.includes(technology) ? '☑' : '☐'} NFC-${label}`}
              onPress={() => toggleTechnology(technology)}
            />
          ))}
          <NfcButton
            title={`${skipNdefCheck ? '☑' : '☐'} Skip NDEF check`}
            onPress={() => setSkipNdefCheck((value) => !value)}
          />
          {isIOS ? (
            <NfcButton title={`${ndefOnly ? '☑' : '☐'} NDEF only`} onPress={() => setNdefOnly((value) => !value)} />
          ) : (
            <>
              <NfcButton
                title={`${playPlatformSounds ? '☑' : '☐'} Sounds`}
                onPress={() => setPlayPlatformSounds((value) => !value)}
              />
              <NfcButton
                title={`Presence check: ${presenceDelay === undefined ? 'default' : `${presenceDelay} ms`}`}
                onPress={() => setPresenceDelayIndex((index) => (index + 1) % PRESENCE_DELAY_PRESETS.length)}
              />
            </>
          )}
          <NfcButton
            title={`IsoDep timeout: ${isoDepTimeoutMs === undefined ? 'default' : `${isoDepTimeoutMs} ms`}`}
            onPress={() => setIsoDepTimeoutMs((value) => (value === undefined ? DEFAULT_ISODEP_TIMEOUT_MS : undefined))}
          />
        </View>

        <Text fontWeight="semibold" color={textColor}>
          {tag === undefined ? (isIOS ? 'Each action scans a tag' : 'No tag yet') : `Last tag ${describeId(tag)}`}
        </Text>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <NfcButton title="Write text" onPress={writeText} disabled={!canRun} />
          <NfcButton title="Write launch tag" onPress={writeLaunchTag} disabled={!canRun} />
          <NfcButton title="Ultralight pages" onPress={readUltralight} disabled={!canRun} />
          <NfcButton title="IsoDep SELECT" onPress={selectApplication} disabled={!canRun} />
          <NfcButton title="NfcV info" onPress={readNfcV} disabled={!canRun} />
          {Nfc.isMifareClassicSupported ? (
            <NfcButton title="Classic sector 0" onPress={readClassicSector} disabled={!canRun} />
          ) : null}
          {isIOS ? null : (
            <NfcButton title="Ignore until removed" onPress={ignoreUntilRemoved} disabled={tag === undefined} />
          )}
          <NfcButton title="Codec self-test" onPress={selfTest} />
        </View>

        <Text fontWeight="semibold" color={textColor}>
          Timing
        </Text>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <NfcButton
            title={`${isTimingEnabled ? '☑' : '☐'} Log I/O timings`}
            onPress={() => setIsTimingEnabled((value) => !value)}
          />
          <NfcButton
            title={`Benchmark ×${benchmarkIterations}`}
            onPress={() => setBenchmarkPresetIndex((index) => (index + 1) % BENCHMARK_ITERATION_PRESETS.length)}
          />
          <NfcButton title="Run transceive benchmark" onPress={benchmark} disabled={!canRun} />
          <NfcButton title="Clear log" onPress={() => setLog([])} />
        </View>

        <View layout={{ gap: 4 }}>
          {log.map((line, index) => (
            <Text key={`${index}-${line}`} fontSize={13} color={textColor}>
              {line}
            </Text>
          ))}
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}
