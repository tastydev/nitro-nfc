import { useEffect, useMemo, useState } from 'react'
import { NdefCodec, withTechnology, type NdefMessage, type NdefRecord, type NfcTag } from 'nitro-nfc'
import { useNavigation, type TabNavigationProp } from 'nitro-ui-navigation'
import { TextInput, View, type ColorValue } from 'nitro-ui-renderer'
import { errorMessage } from '../demo/activity'
import { useNfcDemo, type TagAction } from '../demo/NfcDemoProvider'
import { explainMissingNdef, isIOS, NO_NDEF_ON_TAG } from '../demo/readerSettings'
import type { TabRoutes } from '../navigation'
import { describeNdefRecord } from '../nfc/describeNdefRecord'
import { lockConfirmedTag, type LockConfirmation } from '../nfc/lockConfirmation'
import { byteCharacter, describeNdefLayout, type NdefByteRole } from '../nfc/ndefLayout'
import { colors } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { Button, Card, LegendItem, Pressable, Segmented } from '../ui/controls'
import { ApiLensButton, Screen, ScreenHeader } from '../ui/Screen'
import { Line, Paragraph } from '../ui/Typography'

type RecordKind = 'text' | 'uri' | 'poster' | 'app'
type FieldKey = 'text' | 'language' | 'uri' | 'posterUri' | 'posterTitle' | 'packageName'
type Values = Record<FieldKey, string>

/** The URL the Android manifest's NDEF_DISCOVERED filter matches, so a tag holding it opens this app. */
const LAUNCH_URI = 'https://nitronfc.example/nfc/demo'
const BYTES_PER_ROW = 8
const MAX_SHOWN_BYTES = 96
const LOCK_CONFIRM_MS = 4000

const initialValues: Values = {
  text: 'Hello from nitro-nfc',
  language: 'en',
  uri: LAUNCH_URI,
  posterUri: 'https://nitronfc.example/nfc',
  posterTitle: 'Nitro NFC Example',
  // The Android application ID falls back to this when local.properties sets none.
  packageName: 'com.example.nitronfcexample',
}

interface KindDefinition {
  label: string
  /** The record's name in the activity feed, such as `text record`. */
  noun: string
  fields: { key: FieldKey; label: string }[]
  hint: string
  build: (values: Values) => NdefRecord
  api: (values: Values) => string
}

const kinds: Record<RecordKind, KindDefinition> = {
  text: {
    label: 'Text',
    noun: 'text record',
    fields: [
      { key: 'text', label: 'Message' },
      { key: 'language', label: 'Language' },
    ],
    hint: 'Stored as UTF-8 with its language code.',
    build: (values) => NdefCodec.createTextRecord(values.text, values.language),
    api: (values) => `NdefCodec.createTextRecord('${values.text}', '${values.language}')`,
  },
  uri: {
    label: 'URL',
    noun: 'URI record',
    fields: [{ key: 'uri', label: 'URL' }],
    hint: 'A known prefix such as https:// shrinks to one byte. On Android, the default URL opens this app through its NDEF intent filter.',
    build: (values) => NdefCodec.createUriRecord(values.uri),
    api: (values) => `NdefCodec.createUriRecord('${values.uri}')`,
  },
  poster: {
    label: 'Poster',
    noun: 'Smart Poster',
    fields: [
      { key: 'posterUri', label: 'URL' },
      { key: 'posterTitle', label: 'Title (en)' },
    ],
    hint: 'A Smart Poster nests a URI record and its title records in one Sp record.',
    build: (values) =>
      NdefCodec.createSmartPosterRecord({
        uri: values.posterUri,
        titles: [{ text: values.posterTitle, languageCode: 'en' }],
      }),
    api: () => 'NdefCodec.createSmartPosterRecord({ uri, titles })',
  },
  app: {
    label: 'App',
    noun: 'Android Application Record',
    fields: [{ key: 'packageName', label: 'Android package' }],
    hint: 'Opens the app on Android, or its Play Store page when it is missing. iOS ignores it.',
    build: (values) => NdefCodec.createAndroidApplicationRecord(values.packageName),
    api: (values) => `NdefCodec.createAndroidApplicationRecord('${values.packageName}')`,
  },
}
const kindOrder: RecordKind[] = ['text', 'uri', 'poster', 'app']

const byteColors: Record<NdefByteRole, { background: ColorValue; text: ColorValue }> = {
  header: { background: 'rgba(255, 90, 11, 0.18)', text: colors.accentLight },
  length: { background: 'rgba(138, 180, 255, 0.16)', text: colors.codeLight },
  type: { background: 'rgba(69, 212, 154, 0.14)', text: colors.successLight },
  payload: { background: colors.raised, text: colors.text },
}

type Draft =
  | { ok: true; message: NdefMessage; bytes: Uint8Array; roles: NdefByteRole[]; summary: string }
  | { ok: false; error: string }

function encodeDraft(kind: RecordKind, values: Values): Draft {
  try {
    const message = { records: [kinds[kind].build(values)] }
    const encoded = NdefCodec.encodeMessage(message)
    const layout = describeNdefLayout(encoded)
    return { ok: true, message, bytes: new Uint8Array(encoded), roles: layout.roles, summary: layout.summary }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

function ByteGrid({ bytes, roles }: { bytes: Uint8Array; roles: NdefByteRole[] }) {
  const shown = Math.min(bytes.length, MAX_SHOWN_BYTES)
  const rows: number[][] = []
  for (let start = 0; start < shown; start += BYTES_PER_ROW) {
    rows.push(Array.from({ length: BYTES_PER_ROW }, (_, column) => start + column))
  }
  return (
    <View layout={{ gap: 4 }}>
      {rows.map((row) => (
        <View key={row[0]} layout={{ flexDirection: 'row', gap: 4 }}>
          {row.map((index) => {
            const byte = index < shown ? bytes[index] : undefined
            if (byte === undefined) return <View key={index} layout={{ flex: 1 }} />
            const look = byteColors[roles[index] ?? 'payload']
            return (
              <View
                key={index}
                layout={{ flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' }}
                style={{ cornerRadius: 7, background: look.background }}
              >
                <Line fontSize={12} fontWeight="medium" color={look.text}>
                  {byte.toString(16).toUpperCase().padStart(2, '0')}
                </Line>
                <Line fontSize={10} color={colors.textSubtle}>
                  {byteCharacter(byte) || ' '}
                </Line>
              </View>
            )
          })}
        </View>
      ))}
      {bytes.length > shown ? (
        <Line fontSize={12} color={colors.textMuted}>
          {`+ ${bytes.length - shown} more bytes`}
        </Line>
      ) : null}
    </View>
  )
}

function SecondaryButton({
  title,
  api,
  onPress,
  tone = 'normal',
  disabled = false,
}: {
  title: string
  api: string
  onPress: () => void
  tone?: 'normal' | 'danger' | 'armed'
  disabled?: boolean
}) {
  const borderColor = tone === 'normal' ? colors.raisedBorder : colors.dangerBorder
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      layout={{
        flex: 1,
        minHeight: 48,
        paddingVertical: 6,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
      }}
      style={{ cornerRadius: 14, background: tone === 'armed' ? colors.dangerSoft : colors.surface, borderColor }}
    >
      <Line fontSize={14} fontWeight="medium" color={tone === 'normal' ? colors.text : colors.danger}>
        {title}
      </Line>
      <ApiLabel>{api}</ApiLabel>
    </Pressable>
  )
}

/** Builds an NDEF record, shows its encoding offline, then writes it to a tag. */
export function WriteScreen() {
  const navigation = useNavigation<TabNavigationProp<TabRoutes>>()
  const { snapshot, isCurrentTag, settings, canRunOnTag, runOnTag, updateSnapshot } = useNfcDemo()
  const [kind, setKind] = useState<RecordKind>('text')
  const [values, setValues] = useState(initialValues)
  const [isBusy, setIsBusy] = useState(false)
  const [confirmation, setConfirmation] = useState<LockConfirmation | undefined>(undefined)
  const target = isIOS ? undefined : snapshot?.tag
  const isLockArmed = confirmation !== undefined && confirmation.target === target
  const definition = kinds[kind]
  const draft = useMemo(() => encodeDraft(kind, values), [kind, values])

  useEffect(() => {
    if (!confirmation) return undefined
    if (confirmation.target !== target) {
      setConfirmation(undefined)
      return undefined
    }
    const timer = setTimeout(() => setConfirmation(undefined), Math.max(0, confirmation.expiresAt - performance.now()))
    return () => clearTimeout(timer)
  }, [confirmation, target])

  const lastNdef = snapshot?.tag.getNdef()
  // Android writes to the last tag, so it needs one with NDEF. iOS scans a tag for each write.
  const missingNdef = !isIOS && snapshot !== undefined && lastNdef === undefined
  const canWrite = canRunOnTag && !missingNdef && !isBusy

  const requireNdef = (tag: NfcTag) => {
    const ndef = tag.getNdef()
    // iOS writes scan their own tag with the NDEF check on, so there a missing handle means the tag has no NDEF.
    if (ndef === undefined) throw new Error(isIOS ? NO_NDEF_ON_TAG : explainMissingNdef(settings))
    return ndef
  }
  const run = async <Result,>(action: TagAction<Result>) => {
    setIsBusy(true)
    const outcome = await runOnTag({ ...action, needsNdef: true })
    setIsBusy(false)
    return outcome
  }
  const writeMessage = async (message: NdefMessage, label: string, detail: string) => {
    const outcome = await run({
      label,
      api: 'ndef.writeMessage(message)',
      run: async (tag) => {
        await withTechnology(requireNdef(tag), (handle) => handle.writeMessage(message))
        return message
      },
      done: () => ({ title: label, detail }),
    })
    if (outcome.ok) updateSnapshot((current) => ({ ...current, message }))
  }

  const write = () => {
    if (!draft.ok) return
    const record = draft.message.records[0]
    const detail = record === undefined ? '' : describeNdefRecord(record)
    return writeMessage(draft.message, `Wrote ${definition.noun}`, detail)
  }
  const erase = () => writeMessage({ records: [NdefCodec.createEmptyRecord()] }, 'Erased the tag', 'one empty record')
  const lock = async () => {
    if (!isIOS && (!target || !isCurrentTag(target))) return
    if (!isLockArmed || performance.now() >= confirmation.expiresAt) {
      setConfirmation({ target, expiresAt: performance.now() + LOCK_CONFIRM_MS })
      return
    }
    setConfirmation(undefined)
    await run({
      label: 'Lock',
      api: 'ndef.makeReadOnly()',
      run: (tag) => lockConfirmedTag(confirmation, tag, isCurrentTag, requireNdef),
      done: () => ({ title: 'Locked the tag', detail: 'It is read-only for good.' }),
    })
  }

  let writeTitle = isIOS ? 'Hold a tag to write' : 'Write to the last tag'
  if (isBusy) writeTitle = isIOS ? 'Hold the tag…' : 'Writing…'
  else if (!isIOS && snapshot === undefined) writeTitle = 'Scan a tag first'

  const total = draft.ok ? draft.bytes.length : 0
  const capacity = lastNdef?.maxSize
  const fits = capacity === undefined || total <= capacity

  return (
    <Screen>
      <ScreenHeader title="Write" actions={<ApiLensButton />} />

      <View layout={{ gap: 6 }}>
        <Segmented
          options={kindOrder.map((key) => ({ label: kinds[key].label, value: key }))}
          value={kind}
          onChange={setKind}
        />
        <ApiLabel>{definition.api(values)}</ApiLabel>
      </View>

      <Card layout={{ padding: 14, gap: 12 }}>
        {definition.fields.map((field) => (
          <View key={field.key} layout={{ gap: 6 }}>
            <Line fontSize={13} fontWeight="medium" color={colors.textMuted}>
              {field.label}
            </Line>
            <TextInput
              key={`${kind}-${field.key}`}
              defaultValue={values[field.key]}
              onTextChanged={(change) => setValues((previous) => ({ ...previous, [field.key]: change.text }))}
              layout={{ height: 44, paddingHorizontal: 12, borderWidth: 1 }}
              style={{ cornerRadius: 10, background: colors.raised, borderColor: colors.raisedBorder }}
            />
          </View>
        ))}
        <Paragraph fontSize={12} lineHeight={16} color={colors.textSubtle}>
          {definition.hint}
        </Paragraph>
      </Card>

      <Card background={colors.sunken} layout={{ padding: 14, gap: 10 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Line fontSize={17} fontWeight="semibold">
            Encoded
          </Line>
          <Line fontSize={13} color={colors.textMuted}>
            {draft.ok ? `${total} bytes · offline, no tag` : 'not encodable'}
          </Line>
        </View>
        <ApiLabel>{'NdefCodec.encodeMessage({ records: [record] })'}</ApiLabel>
        {draft.ok ? (
          <>
            <ByteGrid bytes={draft.bytes} roles={draft.roles} />
            <Paragraph fontSize={12} lineHeight={16} color={colors.textSoft}>
              {draft.summary}
            </Paragraph>
            <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <LegendItem color={colors.accentText} label="Header" />
              <LegendItem color={colors.code} label="Lengths" />
              <LegendItem color={colors.successText} label="Type" />
              <LegendItem color={colors.strongBorder} label="Payload" />
            </View>
          </>
        ) : (
          <Paragraph fontSize={13} color={colors.danger}>
            {draft.error}
          </Paragraph>
        )}
      </Card>

      {capacity === undefined ? (
        <Paragraph fontSize={13} color={colors.textMuted}>
          {missingNdef ? explainMissingNdef(settings) : 'Scan a tag to compare the message with its NDEF capacity.'}
        </Paragraph>
      ) : (
        <View layout={{ gap: 6 }}>
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Line fontSize={13} color={fits ? colors.textMuted : colors.danger}>
              {fits ? 'Fits the last tag' : 'Too large for the last tag'}
            </Line>
            <Line fontSize={13}>{`${total} / ${capacity} B`}</Line>
          </View>
          <View layout={{ height: 8, overflow: 'hidden' }} style={{ cornerRadius: 4, background: colors.raised }}>
            <View
              layout={{
                height: 8,
                width: `${Math.min(100, Math.max(2, Math.round((total / Math.max(capacity, 1)) * 100)))}%`,
              }}
              style={{ cornerRadius: 4, background: fits ? colors.accent : colors.danger }}
            />
          </View>
          <ApiLabel>ndef.maxSize · writeMessage rejects with message-too-large before any I/O</ApiLabel>
        </View>
      )}

      {missingNdef ? (
        <Pressable onPress={() => navigation.navigate('ScanTab', { screen: 'ReaderOptions' })}>
          <Line fontSize={14} fontWeight="semibold" color={colors.accentText}>
            Open Reader options
          </Line>
        </Pressable>
      ) : null}

      <View layout={{ gap: 6 }}>
        <Button title={writeTitle} icon="write" onPress={write} disabled={!canWrite || !draft.ok} />
        <ApiLabel layout={{ alignSelf: 'center' }} textAlign="center">
          {isIOS
            ? 'withNfcTag(options, tag => ndef.writeMessage(message))'
            : 'withTechnology(ndef, h => h.writeMessage(message))'}
        </ApiLabel>
      </View>
      <View layout={{ flexDirection: 'row', gap: 8 }}>
        <SecondaryButton title="Erase tag" api="createEmptyRecord()" onPress={erase} disabled={!canWrite} />
        <SecondaryButton
          title={isLockArmed ? 'Tap again to lock' : 'Lock forever…'}
          api="ndef.makeReadOnly()"
          tone={isLockArmed ? 'armed' : 'danger'}
          onPress={lock}
          disabled={!canWrite}
        />
      </View>
    </Screen>
  )
}
