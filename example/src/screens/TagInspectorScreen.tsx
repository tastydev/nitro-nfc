import { getNfcErrorCode, Nfc, NdefCodec, NfcTechnology, type NdefMessage } from 'nitro-nfc'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { View, type ColorValue } from 'nitro-ui-renderer'
import { errorMessage } from '../demo/activity'
import {
  type TagAction,
  type TagSnapshot,
  type ToolId,
  type ToolStatus,
  useActivity,
  useNfcDemo,
} from '../demo/NfcDemoProvider'
import { explainMissingNdef, isIOS } from '../demo/readerSettings'
import type { ScanRoutes } from '../navigation'
import { mapMemory, type PageRegion } from '../nfc/memoryMap'
import { viewNdefRecord } from '../nfc/ndefRecordView'
import { describeBenchmarkTarget, formatBatchDelta } from '../nfc/runTransceiveBenchmark'
import {
  chipName,
  clockTime,
  compactHex,
  describeUid,
  ndefTypeLabel,
  tagFamily,
  technologyNames,
  vendorName,
} from '../nfc/tagInfo'
import { readClassicSector0, readNfcVInfo, readPages, readVersion, selectApplication } from '../nfc/tagTools'
import { colors } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { Card, Chip, LegendItem, Pressable } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { Screen, SectionHeader } from '../ui/Screen'
import { Line, Paragraph } from '../ui/Typography'

const regionColors: Record<PageRegion, ColorValue> = {
  header: colors.textMuted,
  capability: colors.code,
  ndef: colors.accentLight,
  data: colors.textFaint,
}

const hexByte = (value: number) => `0x${value.toString(16).padStart(2, '0').toUpperCase()}`

function encodedSize(message: NdefMessage): number | undefined {
  try {
    return NdefCodec.encodeMessage(message).byteLength
  } catch {
    return undefined
  }
}

function BackRow({ discoveredAt }: { discoveredAt?: Date }) {
  const navigation = useNavigation()
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44 }}>
      <Pressable
        onPress={() => navigation.goBack()}
        layout={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 8 }}
      >
        <Icon name="chevronLeft" color={colors.accentText} size={22} />
        <Line fontSize={16} fontWeight="medium" color={colors.accentText}>
          Scan
        </Line>
      </Pressable>
      {discoveredAt === undefined ? null : (
        <Line fontSize={13} color={colors.textMuted}>
          {`Discovered ${clockTime(discoveredAt)}`}
        </Line>
      )}
    </View>
  )
}

function Stat({
  value,
  label,
  api,
  valueColor = colors.text,
}: {
  value: string
  label: string
  api: string
  valueColor?: ColorValue
}) {
  return (
    <View layout={{ flex: 1, gap: 2 }}>
      <Line fontSize={15} fontWeight="semibold" color={valueColor}>
        {value}
      </Line>
      <Line fontSize={12} color={colors.textMuted}>
        {label}
      </Line>
      <ApiLabel>{api}</ApiLabel>
    </View>
  )
}

function TagCard({ snapshot, missingNdef }: { snapshot: TagSnapshot; missingNdef: string }) {
  const { tag, version } = snapshot
  const ndef = tag.getNdef()
  return (
    <Card radius={24} borderColor="#2E2219" layout={{ padding: 18, gap: 14 }}>
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Chip
          label={version === undefined ? tagFamily(tag) : chipName(version)}
          background={colors.accentSoft}
          color={colors.accentText}
        />
        <Line fontSize={13} color={colors.textMuted}>
          {version === undefined ? 'from tag.technologies' : `${vendorName(version.vendorId)} · from GET_VERSION`}
        </Line>
      </View>
      <View layout={{ gap: 4 }}>
        <Line fontSize={12} color={colors.textSubtle}>
          {tag.id.byteLength === 0 ? 'UID · hidden in NDEF-only sessions' : `UID · ${tag.id.byteLength} bytes`}
        </Line>
        <Paragraph fontSize={24} fontWeight="medium">
          {describeUid(tag)}
        </Paragraph>
      </View>
      <View layout={{ gap: 8 }}>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {technologyNames(tag).map((name) => (
            <Chip key={name} label={name} outlined />
          ))}
        </View>
        <ApiLabel>tag.id · tag.technologies</ApiLabel>
      </View>
      <View layout={{ paddingTop: 14, flexDirection: 'row', gap: 8 }}>
        <View
          layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
          style={{ background: colors.raisedBorder }}
        />
        {ndef === undefined ? (
          <Paragraph fontSize={13} lineHeight={18} color={colors.textMuted} layout={{ flex: 1 }}>
            {missingNdef}
          </Paragraph>
        ) : (
          <>
            <Stat value={ndefTypeLabel(ndef.type)} label="NFC Forum" api="ndef.type" />
            <Stat value={`${ndef.maxSize} B`} label="NDEF capacity" api="ndef.maxSize" />
            <Stat
              value={ndef.isWritable ? 'Writable' : 'Read-only'}
              valueColor={ndef.isWritable ? colors.successText : colors.textMuted}
              label={ndef.canMakeReadOnly ? 'can lock' : 'cannot lock'}
              api="ndef.isWritable"
            />
          </>
        )}
      </View>
    </Card>
  )
}

function MessageSection({ message }: { message: NdefMessage | undefined }) {
  const size = message === undefined ? undefined : encodedSize(message)
  const count = message?.records.length ?? 0
  return (
    <View layout={{ gap: 8 }}>
      <SectionHeader
        title="NDEF message"
        meta={
          message === undefined
            ? 'empty'
            : `${count} record${count === 1 ? '' : 's'}${size === undefined ? '' : ` · ${size} bytes`}`
        }
      />
      <ApiLabel>tag.getNdef()?.cachedMessage · no radio I/O</ApiLabel>
      {message === undefined ? (
        <Card layout={{ padding: 14 }}>
          <Paragraph fontSize={13} color={colors.textMuted}>
            The tag holds no NDEF message yet. Write one from the Write tab.
          </Paragraph>
        </Card>
      ) : (
        // A record has no identity of its own, so its position in this message is its key.
        message.records
          .map((record, position) => ({ position, view: viewNdefRecord(record) }))
          .map(({ position, view }) => (
            <Card key={position} layout={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 12 }}>
              <View
                layout={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
                style={{ cornerRadius: 10, background: colors.raised }}
              >
                <Line fontSize={15} fontWeight="medium">
                  {view.glyph}
                </Line>
              </View>
              <View layout={{ flex: 1, gap: 3 }}>
                <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Line fontSize={13} fontWeight="semibold" layout={{ flexShrink: 0 }}>
                    {view.kind}
                  </Line>
                  <Line fontSize={12} color={colors.textSubtle} layout={{ flexShrink: 1 }}>
                    {view.format}
                  </Line>
                </View>
                <Paragraph fontSize={15} lineHeight={20}>
                  {view.value}
                </Paragraph>
                <ApiLabel>{view.api}</ApiLabel>
              </View>
            </Card>
          ))
      )}
    </View>
  )
}

function MemorySection({ snapshot }: { snapshot: TagSnapshot }) {
  const { pages } = snapshot
  if (pages === undefined) {
    return (
      <View layout={{ gap: 8 }}>
        <SectionHeader title="Memory" />
        <Card layout={{ padding: 14 }}>
          <Paragraph fontSize={13} color={colors.textMuted}>
            Run Read pages below to dump pages 0–15.
          </Paragraph>
        </Card>
      </View>
    )
  }
  const memory = mapMemory(pages.data)
  const regions = new Set(memory.map((page) => page.region))
  return (
    <View layout={{ gap: 8 }}>
      <SectionHeader title="Memory" meta={`pages 0–${memory.length - 1} · ${Math.round(pages.durationMs)} ms`} />
      <ApiLabel>ultralight.readPageRange(0, 16)</ApiLabel>
      <Card background={colors.sunken} layout={{ paddingVertical: 10, paddingHorizontal: 14 }}>
        {memory.map((page) => (
          <View key={page.index} layout={{ flexDirection: 'row', alignItems: 'center', height: 21 }}>
            <Line fontSize={11} color={colors.textFaint} layout={{ width: 30 }}>
              {String(page.index).padStart(2, '0')}
            </Line>
            <Line fontSize={13} color={regionColors[page.region]} layout={{ flex: 1 }}>
              {page.hex}
            </Line>
            <Line fontSize={13} color={colors.textSubtle} textAlign="end" layout={{ width: 54 }}>
              {page.ascii}
            </Line>
          </View>
        ))}
      </Card>
      <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <LegendItem color={regionColors.header} label="UID & lock" />
        <LegendItem color={regionColors.capability} label="Capability container" />
        {regions.has('ndef') ? <LegendItem color={regionColors.ndef} label="NDEF TLV" /> : null}
        {regions.has('data') ? <LegendItem color={regionColors.data} label="Other data" /> : null}
      </View>
    </View>
  )
}

interface Tool {
  id: ToolId
  title: string
  api: string
  /** Why the tool cannot run on this tag, or `undefined` when it can. */
  unavailable: string | undefined
  /** What the tool does, shown before it ran. */
  idle: string
  onPress: () => void
}

function ToolTile({ tool, status }: { tool: Tool; status: ToolStatus | undefined }) {
  const isAvailable = tool.unavailable === undefined
  const isRunning = status?.state === 'running'
  let dot: ColorValue = colors.success
  let text = tool.idle
  if (!isAvailable) {
    dot = colors.inactiveDot
    text = tool.unavailable ?? ''
  } else if (status?.state === 'running') {
    dot = colors.accent
    text = isIOS ? 'Hold the tag…' : 'Running…'
  } else if (status !== undefined) {
    dot = status.state === 'failed' ? colors.danger : colors.success
    text = status.text
  }
  return (
    <Pressable
      onPress={isRunning ? undefined : tool.onPress}
      disabled={!isAvailable}
      layout={{ flex: 1, minHeight: 86, padding: 12, gap: 3, borderWidth: 1 }}
      style={{ cornerRadius: 16, background: colors.surface, borderColor: colors.surfaceBorder }}
    >
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View layout={{ width: 7, height: 7, flexShrink: 0 }} style={{ cornerRadius: 3.5, background: dot }} />
        <Line fontSize={14} fontWeight="semibold" layout={{ flexShrink: 1 }}>
          {tool.title}
        </Line>
      </View>
      <Paragraph
        fontSize={12}
        lineHeight={16}
        numberOfLines={2}
        color={status?.state === 'failed' ? colors.danger : colors.textMuted}
      >
        {text}
      </Paragraph>
      <View layout={{ flex: 1 }} />
      <ApiLabel>{tool.api}</ApiLabel>
    </Pressable>
  )
}

/** Everything the last tag revealed, and the tools its technologies allow. */
export function TagInspectorScreen() {
  const navigation = useNavigation<StackNavigationProp<ScanRoutes>>()
  const { snapshot, settings, updateSnapshot, runOnTag, runBenchmark, benchmarkIterations } = useNfcDemo()
  const { log } = useActivity()

  if (snapshot === undefined) {
    return (
      <Screen>
        <BackRow />
        <Paragraph fontSize={15} color={colors.textMuted}>
          No tag yet. Start scanning and hold a tag to the phone.
        </Paragraph>
      </Screen>
    )
  }

  const { tag } = snapshot
  const setTool = (id: ToolId, status: ToolStatus) =>
    updateSnapshot((current) => ({ ...current, tools: { ...current.tools, [id]: status } }))
  const failed = (error: unknown): ToolStatus => ({
    state: 'failed',
    text: getNfcErrorCode(error) ?? errorMessage(error),
  })

  /** Runs a tool's radio operation and keeps its outcome on the tile. */
  const runTool = async <Result,>(
    id: ToolId,
    action: TagAction<Result>,
    describe: (result: Result) => { status: string; changes?: Partial<TagSnapshot> },
  ) => {
    setTool(id, { state: 'running' })
    const outcome = await runOnTag(action)
    updateSnapshot((current) => {
      if (!outcome.ok) return { ...current, tools: { ...current.tools, [id]: failed(outcome.error) } }
      const { status, changes } = describe(outcome.value)
      return { ...current, ...changes, tools: { ...current.tools, [id]: { state: 'done', text: status } } }
    })
  }

  const ignoreUntilRemoved = () => {
    const accepted = tag.ignoreUntilRemoved(1000, () =>
      log({ kind: 'tag', icon: 'tag', title: 'Ignored tag removed', detail: describeUid(tag), api: 'onRemoved()' }),
    )
    if (accepted) {
      log({
        kind: 'action',
        icon: 'check',
        title: 'Ignoring the tag until it is removed',
        api: 'tag.ignoreUntilRemoved(1000, onRemoved)',
      })
    } else {
      log({
        kind: 'error',
        icon: 'cross',
        title: 'The platform refused to ignore the tag',
        api: 'tag.ignoreUntilRemoved(1000, onRemoved)',
      })
    }
    setTool(
      'ignore',
      accepted ? { state: 'done', text: 'Ignored until removed' } : { state: 'failed', text: 'Refused' },
    )
  }

  const ndef = tag.getNdef()
  const hasUltralight = tag.getMifareUltralight() !== undefined
  const benchmarkTarget = describeBenchmarkTarget(tag)
  let classicUnavailable: string | undefined
  if (!Nfc.isMifareClassicSupported) classicUnavailable = isIOS ? 'Android only' : 'This phone cannot read it'
  else if (tag.getMifareClassic() === undefined) classicUnavailable = 'Needs MIFARE Classic'
  let writeUnavailable: string | undefined
  // On iOS the Write tab scans its own tag with the NDEF check on, so it works whatever this tag reported.
  if (!isIOS && ndef === undefined) writeUnavailable = 'No Ndef handle'
  else if (!isIOS && ndef?.isWritable === false) writeUnavailable = 'Read-only tag'

  const tools: Tool[] = [
    {
      id: 'version',
      title: 'GET_VERSION',
      api: 'ultralight.getVersion()',
      unavailable: hasUltralight ? undefined : 'Needs MIFARE Ultralight',
      idle: 'Chip and storage size',
      onPress: () =>
        runTool(
          'version',
          {
            label: 'GET_VERSION',
            api: 'ultralight.getVersion()',
            technology: NfcTechnology.MifareUltralight,
            run: readVersion,
            done: (version) => ({
              title: `GET_VERSION: ${chipName(version)}`,
              detail: `${vendorName(version.vendorId)} · product ${hexByte(version.productType)} · storage ${hexByte(version.storageSize)}`,
            }),
          },
          (version) => ({
            status: `${chipName(version)} · storage ${hexByte(version.storageSize)}`,
            changes: { version },
          }),
        ),
    },
    {
      id: 'pages',
      title: 'Read pages',
      api: 'readPageRange(0, 16)',
      unavailable: hasUltralight ? undefined : 'Needs MIFARE Ultralight',
      idle: 'Pages 0–15',
      onPress: () =>
        runTool(
          'pages',
          {
            label: 'Read pages',
            api: 'ultralight.readPageRange(0, 16)',
            technology: NfcTechnology.MifareUltralight,
            run: readPages,
            done: (dump) => ({
              title: 'Read pages 0–15',
              detail: `${dump.data.byteLength} bytes in ${Math.round(dump.durationMs)} ms`,
            }),
          },
          (dump) => ({ status: `0–15 in ${Math.round(dump.durationMs)} ms`, changes: { pages: dump } }),
        ),
    },
    {
      id: 'write',
      title: 'Write NDEF',
      api: 'ndef.writeMessage(message)',
      unavailable: writeUnavailable,
      idle: 'Opens Write',
      onPress: () => navigation.getParent()?.navigate('Write'),
    },
    {
      id: 'benchmark',
      title: 'Benchmark',
      api: 'transceiveMany(frames)',
      unavailable: benchmarkTarget === undefined ? 'No raw transceive' : undefined,
      idle: `${benchmarkTarget ?? ''} ×${benchmarkIterations}`,
      onPress: async () => {
        setTool('benchmark', { state: 'running' })
        const outcome = await runBenchmark()
        setTool(
          'benchmark',
          outcome.ok
            ? { state: 'done', text: `${formatBatchDelta(outcome.value.savedPercent)} batched · details in Lab` }
            : failed(outcome.error),
        )
      },
    },
    {
      id: 'ignore',
      title: 'Ignore until removed',
      api: 'ignoreUntilRemoved()',
      unavailable: isIOS ? 'Android only' : undefined,
      idle: 'No reports while in range',
      onPress: ignoreUntilRemoved,
    },
    {
      id: 'isoDep',
      title: 'IsoDep SELECT',
      api: 'isoDep.sendApdu(command)',
      unavailable: tag.getIsoDep() === undefined ? 'Needs an ISO-DEP card' : undefined,
      idle: isIOS ? 'Application from Info.plist' : 'Payment directory (PPSE)',
      onPress: () =>
        runTool(
          'isoDep',
          {
            label: 'IsoDep SELECT',
            api: 'isoDep.sendApdu(command)',
            technology: NfcTechnology.IsoDep,
            run: (current) => selectApplication(current, settings.isoDepTimeoutMs),
            done: (result) => ({
              title: `Selected ${result.application}`,
              detail: `SW ${result.statusWord.toString(16).toUpperCase()} · timeout ${result.timeoutMs} ms · ${compactHex(result.data) || 'no data'}`,
            }),
          },
          (result) => ({ status: `SW ${result.statusWord.toString(16).toUpperCase().padStart(4, '0')}` }),
        ),
    },
    {
      id: 'nfcV',
      title: 'NfcV info',
      api: 'nfcV.getSystemInfo()',
      unavailable: tag.getNfcV() === undefined ? 'Needs an ISO 15693 tag' : undefined,
      idle: 'Blocks and manufacturer',
      onPress: () =>
        runTool(
          'nfcV',
          {
            label: 'NfcV system info',
            api: 'nfcV.getSystemInfo()',
            technology: NfcTechnology.NfcV,
            run: readNfcVInfo,
            done: ({ manufacturerCode, info }) => ({
              title: 'Read NfcV system info',
              detail: `manufacturer ${hexByte(manufacturerCode)} · ${info.blockCount ?? '?'} blocks of ${info.blockSize ?? '?'} bytes`,
            }),
          },
          ({ info }) => ({ status: `${info.blockCount ?? '?'} blocks × ${info.blockSize ?? '?'} B` }),
        ),
    },
    {
      id: 'classic',
      title: 'Classic sector 0',
      api: 'readSector(0, key, A)',
      unavailable: classicUnavailable,
      idle: 'Transport key A',
      onPress: () =>
        runTool(
          'classic',
          {
            label: 'MIFARE Classic sector 0',
            api: 'classic.readSector(0, key, MifareClassicKeyType.A)',
            technology: NfcTechnology.MifareClassic,
            run: readClassicSector0,
            done: ({ data, access }) => ({
              title: 'Read MIFARE Classic sector 0',
              detail: `${compactHex(data)} · access ${access === undefined ? 'inconsistent' : JSON.stringify(access)}`,
            }),
          },
          ({ access }) => ({ status: access === undefined ? 'Inconsistent access bits' : 'Access bits OK' }),
        ),
    },
  ]
  const availableCount = tools.filter((tool) => tool.unavailable === undefined).length
  const toolRows = [0, 2, 4, 6].map((start) => tools.slice(start, start + 2))

  return (
    <Screen gap={22}>
      <BackRow discoveredAt={snapshot.discoveredAt} />
      <TagCard snapshot={snapshot} missingNdef={explainMissingNdef(settings)} />
      {ndef === undefined ? null : <MessageSection message={snapshot.message} />}
      {hasUltralight ? <MemorySection snapshot={snapshot} /> : null}

      <View layout={{ gap: 8 }}>
        <SectionHeader title="Tools for this tag" meta={`${availableCount} of ${tools.length} available`} />
        {toolRows.map((row) => (
          <View key={row[0]?.id} layout={{ flexDirection: 'row', gap: 8 }}>
            {row.map((tool) => (
              <ToolTile key={tool.id} tool={tool} status={snapshot.tools[tool.id]} />
            ))}
          </View>
        ))}
        <Paragraph fontSize={12} lineHeight={16} color={colors.textSubtle}>
          {isIOS
            ? 'Each tool opens the system sheet and runs on the tag you hold up (withNfcTag).'
            : 'Each tool runs on this tag while it stays in range, as the reader stays armed.'}
        </Paragraph>
      </View>
    </Screen>
  )
}
