import { useEffect, useState, type ReactNode } from 'react'
import { View, type ColorValue } from 'nitro-ui-renderer'
import { useActivity, useNfcDemo } from '../demo/NfcDemoProvider'
import { isIOS } from '../demo/readerSettings'
import { runCodecSelfTest, type SelfTestResult } from '../nfc/runCodecSelfTest'
import { formatBatchDelta, type BenchmarkResult, type TimingStats } from '../nfc/runTransceiveBenchmark'
import { colors } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { Button, Card, LegendItem, Pressable, Segmented, Switch } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { ApiLensButton, Screen, ScreenHeader } from '../ui/Screen'
import { Line, Paragraph } from '../ui/Typography'

const ITERATION_PRESETS = [10, 50]
const RECENT_TIMINGS = 3

/** `part` as a width relative to `whole`, clamped to 0–100%. */
function percent(part: number, whole: number): `${number}%` {
  const value = whole <= 0 ? 0 : (part / whole) * 100
  return `${Math.round(Math.min(100, Math.max(0, value)) * 10) / 10}%`
}

function LabCard({ children }: { children: ReactNode }) {
  return (
    <Card radius={20} layout={{ paddingVertical: 16, paddingHorizontal: 14, gap: 10 }}>
      {children}
    </Card>
  )
}

function CardTitle({ children }: { children: string }) {
  return (
    <Line fontSize={18} fontWeight="semibold" layout={{ flex: 1 }}>
      {children}
    </Line>
  )
}

function SelfTestCard() {
  const { snapshot } = useNfcDemo()
  const { log } = useActivity()
  const tag = snapshot?.tag
  const [results, setResults] = useState<SelfTestResult[]>(() => runCodecSelfTest(undefined))
  // A tag whose NDEF the platform read adds a check that the C++ codec decodes that message the same way.
  useEffect(() => {
    setResults(runCodecSelfTest(tag?.getNdef()?.cachedMessage))
  }, [tag])

  const passed = results.filter((result) => result.passed).length
  const allPassed = passed === results.length
  const runAgain = () => {
    const next = runCodecSelfTest(tag?.getNdef()?.cachedMessage)
    setResults(next)
    const failures = next.filter((result) => !result.passed)
    log(
      failures.length === 0
        ? {
            kind: 'action',
            icon: 'check',
            title: `Codec self-test: ${next.length} / ${next.length} passed`,
            api: 'NdefCodec · MifareClassicCodec',
          }
        : {
            kind: 'error',
            icon: 'cross',
            title: `Codec self-test: ${failures.length} failed`,
            detail: failures.map((result) => result.name).join(' · '),
            api: 'NdefCodec · MifareClassicCodec',
          },
    )
  }

  return (
    <LabCard>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <CardTitle>Codec self-test</CardTitle>
        <View
          layout={{ paddingVertical: 5, paddingHorizontal: 9 }}
          style={{ cornerRadius: 9, background: allPassed ? colors.successSoft : colors.dangerSoft }}
        >
          <Line fontSize={12} fontWeight="semibold" color={allPassed ? colors.successText : colors.danger}>
            {`${passed} / ${results.length} passed`}
          </Line>
        </View>
        <Pressable
          onPress={runAgain}
          layout={{ width: 36, height: 36, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
          style={{ cornerRadius: 18, background: colors.raised, borderColor: colors.raisedBorder }}
        >
          <Icon name="refresh" color={colors.text} size={16} />
        </Pressable>
      </View>
      <Paragraph fontSize={13} lineHeight={18} color={colors.textMuted}>
        Shared C++ codecs, byte-identical on iOS and Android. Runs without a tag.
      </Paragraph>
      <ApiLabel>NdefCodec · MifareClassicCodec</ApiLabel>
      <View layout={{ marginTop: 2 }}>
        {results.map((result) => (
          <View
            key={result.name}
            layout={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 3 }}
          >
            <View layout={{ paddingTop: 1 }}>
              <Icon
                name={result.passed ? 'check' : 'cross'}
                color={result.passed ? colors.success : colors.danger}
                size={16}
              />
            </View>
            <Paragraph fontSize={13} lineHeight={18} layout={{ flex: 1 }}>
              {result.name}
            </Paragraph>
            <Line fontSize={11} color={colors.textSubtle} layout={{ paddingTop: 2 }}>
              {result.codec}
            </Line>
          </View>
        ))}
      </View>
    </LabCard>
  )
}

function Bar({
  label,
  total,
  segments,
}: {
  label: string
  total: number
  segments: { width: `${number}%`; color: ColorValue }[]
}) {
  return (
    <View layout={{ gap: 6 }}>
      <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Line fontSize={13}>{label}</Line>
        <Line fontSize={13} color={colors.textMuted}>{`${total.toFixed(1)} ms`}</Line>
      </View>
      <View
        layout={{ height: 12, flexDirection: 'row', overflow: 'hidden' }}
        style={{ cornerRadius: 6, background: colors.raised }}
      >
        {segments.map((segment) => (
          <View
            key={String(segment.color)}
            layout={{ width: segment.width, height: 12 }}
            style={{ background: segment.color }}
          />
        ))}
      </View>
    </View>
  )
}

const milliseconds = (value: number | undefined) => (value === undefined ? 'n/a' : `${value.toFixed(2)} ms`)
const spread = (timing: TimingStats | undefined) =>
  timing === undefined ? undefined : `${timing.minimum.toFixed(2)}–${timing.maximum.toFixed(2)}`

interface TimingCell {
  value: number | undefined
  /** A second line under the value, such as the min–max range. */
  note?: string
}

function TimingValue({ cell }: { cell: TimingCell }) {
  return (
    <View layout={{ flex: 1, gap: 1 }}>
      <Line fontSize={13}>{milliseconds(cell.value)}</Line>
      {cell.note === undefined ? null : (
        <Line fontSize={11} color={colors.textSubtle}>
          {cell.note}
        </Line>
      )}
    </View>
  )
}

/** The average time of one APDU or frame, sent one by one and in a batch, with the min–max range of each. */
function PerExchangeTable({ result }: { result: BenchmarkResult }) {
  const perBatchFrame = (total: number | undefined) => (total === undefined ? undefined : total / result.iterations)
  const rows: { label: string; oneByOne: TimingCell; batched: TimingCell }[] = [
    {
      label: 'JS round trip',
      oneByOne: { value: result.roundTrip?.average, note: spread(result.roundTrip) },
      batched: { value: perBatchFrame(result.batchTotalMs), note: 'whole batch ÷ n' },
    },
    {
      label: 'JS ↔ native (est.)',
      oneByOne: { value: result.overheadPerCallMs },
      batched: {
        value: perBatchFrame(result.batchTotalMs - result.batchQueuedMs - result.batchThreadMs),
      },
    },
    {
      label: 'Radio',
      oneByOne: { value: result.sequentialRadio?.average, note: spread(result.sequentialRadio) },
      batched: { value: result.batchRadio?.average, note: spread(result.batchRadio) },
    },
    {
      label: 'NFC thread',
      oneByOne: { value: result.sequentialThread?.average, note: spread(result.sequentialThread) },
      batched: { value: perBatchFrame(result.batchThreadMs), note: 'whole batch ÷ n' },
    },
    {
      label: 'Queued',
      oneByOne: { value: result.sequentialQueue?.average, note: spread(result.sequentialQueue) },
      batched: { value: result.batchQueuedMs, note: 'once per batch' },
    },
  ]
  return (
    <View layout={{ gap: 6 }}>
      <View
        layout={{ paddingVertical: 10, paddingHorizontal: 12, gap: 8 }}
        style={{ cornerRadius: 12, background: colors.sunken }}
      >
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <Line fontSize={13} fontWeight="semibold" layout={{ width: 96 }}>
            {`Per ${result.unit}`}
          </Line>
          <Line fontSize={12} color={colors.textMuted} layout={{ flex: 1 }}>
            one by one
          </Line>
          <Line fontSize={12} color={colors.textMuted} layout={{ flex: 1 }}>
            batched
          </Line>
        </View>
        {rows.map((row) => (
          <View key={row.label} layout={{ flexDirection: 'row', gap: 8 }}>
            <Line fontSize={13} color={colors.textMuted} layout={{ width: 96 }}>
              {row.label}
            </Line>
            <TimingValue cell={row.oneByOne} />
            <TimingValue cell={row.batched} />
          </View>
        ))}
      </View>
      <ApiLabel>NfcIoTiming: frameDurationsMs · durationMs · queuedMs</ApiLabel>
    </View>
  )
}

function BenchmarkResults({ result }: { result: BenchmarkResult }) {
  const scale = Math.max(result.sequentialTotalMs, result.batchTotalMs)
  const sequentialRadio = Math.min(result.sequentialRadioMs, result.sequentialTotalMs)
  const batchRadio = Math.min(result.batchRadioMs, result.batchTotalMs)
  return (
    <>
      <Bar
        label={`transceive ×${result.iterations}`}
        total={result.sequentialTotalMs}
        segments={[
          { width: percent(sequentialRadio, scale), color: colors.inactiveDot },
          { width: percent(result.sequentialTotalMs - sequentialRadio, scale), color: colors.code },
        ]}
      />
      <Bar
        label={`transceiveMany ×${result.iterations}`}
        total={result.batchTotalMs}
        segments={[
          { width: percent(batchRadio, scale), color: colors.inactiveDot },
          { width: percent(result.batchTotalMs - batchRadio, scale), color: colors.code },
        ]}
      />
      <View layout={{ flexDirection: 'row', gap: 14 }}>
        <LegendItem color={colors.inactiveDot} label="Radio" />
        <LegendItem color={colors.code} label="Non-radio time" />
      </View>
      <PerExchangeTable result={result} />
      <View layout={{ paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
          style={{ background: colors.raisedBorder }}
        />
        <Line fontSize={34} fontWeight="semibold" color={colors.accentText}>
          {formatBatchDelta(result.savedPercent)}
        </Line>
        <Paragraph fontSize={14} lineHeight={20} color={colors.textSoft} layout={{ flex: 1 }}>
          {`Batching ${result.savedMs >= 0 ? 'saved' : 'added'} ${Math.abs(result.savedMs).toFixed(0)} ms, about ${Math.abs(result.savedMs / result.iterations).toFixed(2)} ms per ${result.unit}.`}
        </Paragraph>
      </View>
    </>
  )
}

function BenchmarkCard() {
  const { benchmark, benchmarkIterations, setBenchmarkIterations, runBenchmark, canRunOnTag } = useNfcDemo()
  const { result, isRunning } = benchmark

  let buttonTitle = isIOS ? 'Hold a tag to run' : 'Run on the last tag'
  if (isRunning) buttonTitle = isIOS ? 'Hold the tag…' : 'Running…'
  else if (!canRunOnTag) buttonTitle = 'Scan a tag first'

  return (
    <LabCard>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <CardTitle>Batching benchmark</CardTitle>
        <Segmented
          compact
          options={ITERATION_PRESETS.map((iterations) => ({ label: `×${iterations}`, value: iterations }))}
          value={benchmarkIterations}
          onChange={setBenchmarkIterations}
        />
      </View>
      <Paragraph fontSize={13} lineHeight={18} color={colors.textMuted}>
        {result === undefined
          ? 'Sends one read-only frame one call at a time with transceive, then in one batch with transceiveMany.'
          : `Same frame, ${result.frameHex} (${result.targetName}), sent one call at a time, then in one batch.`}
      </Paragraph>
      {result === undefined ? null : <BenchmarkResults result={result} />}
      <ApiLabel>transceiver.transceiveMany(frames) vs transceive(frame)</ApiLabel>
      <Button title={buttonTitle} variant="outline" onPress={runBenchmark} disabled={isRunning || !canRunOnTag} />
      <Paragraph fontSize={12} lineHeight={16} color={colors.textSubtle} textAlign="center">
        {result === undefined
          ? 'Picks a harmless read for the tag: Ultralight READ, ISO 7816 SELECT, ISO 15693 READ or FeliCa polling.'
          : 'Measured on this phone and tag. Other tags and phones give other numbers.'}
      </Paragraph>
    </LabCard>
  )
}

function TimingCard() {
  const { isTimingEnabled, setTimingEnabled } = useNfcDemo()
  const { events } = useActivity()
  const timings = events.filter((event) => event.kind === 'timing').slice(0, RECENT_TIMINGS)
  return (
    <LabCard>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View layout={{ flex: 1, gap: 2 }}>
          <Line fontSize={18} fontWeight="semibold">
            Log I/O timings
          </Line>
          <Paragraph fontSize={12} lineHeight={16} color={colors.textMuted}>
            Measured natively. Free while nothing listens.
          </Paragraph>
        </View>
        <Switch value={isTimingEnabled} onChange={setTimingEnabled} />
      </View>
      <ApiLabel>Nfc.addOnIoTimingListener(listener)</ApiLabel>
      {isTimingEnabled ? (
        <View style={{ cornerRadius: 12, background: colors.sunken }}>
          {timings.length === 0 ? (
            <Paragraph fontSize={12} color={colors.textMuted} layout={{ padding: 12 }}>
              Run a tool on a tag to see its timings here and in Activity.
            </Paragraph>
          ) : (
            timings.map((event, index) => (
              <View key={event.id} layout={{ paddingVertical: 9, paddingHorizontal: 12, gap: 2 }}>
                {index === 0 ? null : (
                  <View
                    layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
                    style={{ background: colors.surfaceBorder }}
                  />
                )}
                <Line fontSize={12}>{event.title}</Line>
                <Paragraph fontSize={11} color={colors.textMuted}>
                  {event.detail ?? ''}
                </Paragraph>
              </View>
            ))
          )}
        </View>
      ) : null}
    </LabCard>
  )
}

export function LabScreen() {
  return (
    <Screen>
      <View layout={{ gap: 4 }}>
        <ScreenHeader title="Lab" actions={<ApiLensButton />} />
        <Paragraph fontSize={14} lineHeight={20} color={colors.textMuted}>
          Check the codecs and measure the radio.
        </Paragraph>
      </View>
      <SelfTestCard />
      <BenchmarkCard />
      <TimingCard />
    </Screen>
  )
}
