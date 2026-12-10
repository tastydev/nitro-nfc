import type { ReactNode } from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import { TextInput, View } from 'nitro-ui-renderer'
import { useNfcDemo } from '../demo/NfcDemoProvider'
import { ISODEP_TIMEOUT_PRESETS, isIOS, POLLING_TECHNOLOGIES, PRESENCE_DELAY_PRESETS } from '../demo/readerSettings'
import { colors } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { PlatformBadge, Pressable, Segmented, Switch } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { Screen } from '../ui/Screen'
import { Caption, Line, Paragraph } from '../ui/Typography'

type PlatformName = 'iOS' | 'Android'

/** Whether a setting that only `platform` reads applies here. */
const appliesHere = (platform: PlatformName | undefined) => platform === undefined || (platform === 'iOS') === isIOS

function GroupHeader({ title, api }: { title: string; api?: string }) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <Caption>{title}</Caption>
      {api === undefined ? null : <ApiLabel>{api}</ApiLabel>}
    </View>
  )
}

function Group({ children }: { children: ReactNode }) {
  return <View style={{ cornerRadius: 16, background: colors.raised }}>{children}</View>
}

interface SwitchRowProps {
  title: string
  description: string
  api: string
  value: boolean
  onChange: (value: boolean) => void
  platform?: PlatformName
  isFirst?: boolean
  disabled?: boolean
}

function SwitchRow({
  title,
  description,
  api,
  value,
  onChange,
  platform,
  isFirst = false,
  disabled = false,
}: SwitchRowProps) {
  const isDisabled = disabled || !appliesHere(platform)
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
      }}
      style={{ opacity: isDisabled ? 0.45 : 1 }}
    >
      {isFirst ? null : <Divider />}
      <View layout={{ flex: 1, gap: 2 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Line fontSize={15} fontWeight="medium">
            {title}
          </Line>
          {platform === undefined ? null : <PlatformBadge platform={platform} />}
        </View>
        <Paragraph fontSize={12} lineHeight={16} color={colors.textMuted}>
          {description}
        </Paragraph>
        <ApiLabel>{api}</ApiLabel>
      </View>
      <Switch value={value} onChange={onChange} disabled={isDisabled} />
    </View>
  )
}

/** A hairline across the top of a grouped row. */
function Divider() {
  return (
    <View
      layout={{ position: 'absolute', top: 0, left: 14, right: 0, height: 1 }}
      style={{ background: colors.raisedBorder }}
    />
  )
}

interface PresetRowProps {
  title: string
  api: string
  presets: (number | undefined)[]
  value: number | undefined
  onChange: (value: number | undefined) => void
  platform?: PlatformName
  isFirst?: boolean
}

function PresetRow({ title, api, presets, value, onChange, platform, isFirst = false }: PresetRowProps) {
  const isDisabled = !appliesHere(platform)
  return (
    <View layout={{ gap: 8, paddingVertical: 12, paddingHorizontal: 14 }} style={{ opacity: isDisabled ? 0.45 : 1 }}>
      {isFirst ? null : <Divider />}
      <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Line fontSize={15} fontWeight="medium">
          {title}
        </Line>
        {platform === undefined ? null : <PlatformBadge platform={platform} />}
        <View layout={{ flex: 1 }} />
        <ApiLabel>{api}</ApiLabel>
      </View>
      <Segmented
        options={presets.map((preset) => ({ label: preset === undefined ? 'Default' : `${preset} ms`, value: preset }))}
        value={value}
        onChange={onChange}
        disabled={isDisabled}
      />
    </View>
  )
}

function TechnologyTile({
  name,
  standard,
  isOn,
  onPress,
}: {
  name: string
  standard: string
  isOn: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      layout={{ flex: 1, minHeight: 72, padding: 12, gap: 4, borderWidth: 1.5 }}
      style={{
        cornerRadius: 16,
        background: isOn ? colors.accentFaint : colors.raised,
        borderColor: isOn ? colors.accent : colors.raisedBorder,
      }}
    >
      <Line fontSize={16} fontWeight="semibold" layout={{ marginRight: 24 }}>
        {name}
      </Line>
      <Paragraph fontSize={12} lineHeight={16} color={colors.textMuted}>
        {standard}
      </Paragraph>
      <View
        layout={{
          position: 'absolute',
          top: 10,
          right: 10,
          width: 20,
          height: 20,
          borderWidth: 1.5,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        style={{
          cornerRadius: 10,
          background: isOn ? colors.accent : 'transparent',
          borderColor: isOn ? colors.accent : colors.inactiveDot,
        }}
      >
        {isOn ? <Icon name="check" color={colors.onAccent} size={13} /> : null}
      </View>
    </Pressable>
  )
}

/** The reader options sheet. Its settings feed `Nfc.createReaderSession(options)`. */
export function ReaderOptionsScreen() {
  const navigation = useNavigation()
  const { settings, updateSettings } = useNfcDemo()
  // NDEF-only sessions always read NDEF.
  const isSkipNdefCheckFixed = isIOS && settings.ndefOnly

  const toggleTechnology = (technology: (typeof POLLING_TECHNOLOGIES)[number]['technology']) => {
    const isOn = settings.technologies.includes(technology)
    // A session needs at least one technology, so the last one stays on.
    if (isOn && settings.technologies.length === 1) return
    updateSettings({
      technologies: POLLING_TECHNOLOGIES.map((item) => item.technology).filter((item) =>
        item === technology ? !isOn : settings.technologies.includes(item),
      ),
    })
  }
  const tileRows = [POLLING_TECHNOLOGIES.slice(0, 2), POLLING_TECHNOLOGIES.slice(2, 4)]

  return (
    <Screen gap={16} topPadding={16} background={colors.surface}>
      <View layout={{ gap: 4 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Line fontSize={22} fontWeight="semibold">
            Reader options
          </Line>
          <Pressable
            onPress={() => navigation.goBack()}
            layout={{ minWidth: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}
          >
            <Line fontSize={16} fontWeight="semibold" color={colors.accentText}>
              Done
            </Line>
          </Pressable>
        </View>
        <Paragraph fontSize={13} lineHeight={18} color={colors.textMuted}>
          {isIOS ? 'Applied the next time you start scanning.' : 'An armed reader restarts with these right away.'}
        </Paragraph>
        <ApiLabel>Nfc.createReaderSession(options)</ApiLabel>
      </View>

      <View layout={{ gap: 8 }}>
        <GroupHeader title="Poll for" api="technologies" />
        {tileRows.map((row) => (
          <View key={row.map((item) => item.letter).join('')} layout={{ flexDirection: 'row', gap: 8 }}>
            {row.map((item) => (
              <TechnologyTile
                key={item.letter}
                name={item.name}
                standard={item.standard}
                isOn={settings.technologies.includes(item.technology)}
                onPress={() => toggleTechnology(item.technology)}
              />
            ))}
          </View>
        ))}
        {isIOS ? (
          <Paragraph fontSize={12} lineHeight={16} color={colors.textSubtle}>
            NFC-F needs FeliCa system codes in the app's Info.plist, and NFC-B polls together with NFC-A.
          </Paragraph>
        ) : null}
      </View>

      <View layout={{ gap: 8 }}>
        <GroupHeader title="Discovery" />
        <Group>
          <SwitchRow
            isFirst
            title="Skip NDEF check"
            description="Faster discovery. Tags then report no Ndef handle."
            api="skipNdefCheck"
            value={settings.skipNdefCheck}
            onChange={(value) => updateSettings({ skipNdefCheck: value })}
            disabled={isSkipNdefCheckFixed}
          />
          <SwitchRow
            title="Platform sounds"
            description={isIOS ? 'The scanning sheet plays its own sound.' : 'System beep when a tag is found.'}
            api="playPlatformSounds"
            platform="Android"
            value={settings.playPlatformSounds}
            onChange={(value) => updateSettings({ playPlatformSounds: value })}
          />
          <SwitchRow
            title="NDEF-only session"
            description="No Info.plist identifiers needed, but tags offer only Ndef and their id is empty."
            api="ndefOnly"
            platform="iOS"
            value={settings.ndefOnly}
            onChange={(value) => updateSettings({ ndefOnly: value })}
          />
        </Group>
      </View>

      <View layout={{ gap: 8 }}>
        <GroupHeader title="Timing" />
        <Group>
          <PresetRow
            isFirst
            title="Presence check"
            api="presenceCheckDelayMs"
            platform="Android"
            presets={PRESENCE_DELAY_PRESETS}
            value={settings.presenceCheckDelayMs}
            onChange={(value) => updateSettings({ presenceCheckDelayMs: value })}
          />
          <PresetRow
            title="IsoDep timeout"
            api="isoDep.setTimeout(ms)"
            platform="Android"
            presets={ISODEP_TIMEOUT_PRESETS}
            value={settings.isoDepTimeoutMs}
            onChange={(value) => updateSettings({ isoDepTimeoutMs: value })}
          />
        </Group>
      </View>

      <View layout={{ gap: 8 }} style={{ opacity: isIOS ? 1 : 0.45 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Caption>Scanning sheet message</Caption>
          <PlatformBadge platform="iOS" />
          <View layout={{ flex: 1 }} />
          <ApiLabel>alertMessage</ApiLabel>
        </View>
        <TextInput
          defaultValue={settings.alertMessage}
          placeholder="System default"
          onTextChanged={(change) => updateSettings({ alertMessage: change.text })}
          isUserInteractionEnabled={isIOS}
          layout={{ height: 46, paddingHorizontal: 14, borderWidth: 1 }}
          style={{ cornerRadius: 12, background: colors.raised, borderColor: colors.raisedBorder }}
        />
      </View>
    </Screen>
  )
}
