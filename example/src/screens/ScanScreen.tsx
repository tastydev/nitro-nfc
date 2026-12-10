import { useMemo } from 'react'
import { Nfc, type NfcAntennaInfo } from 'nitro-nfc'
import { useNavigation, type StackNavigationProp } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useNfcDemo } from '../demo/NfcDemoProvider'
import { isIOS, summarizeSettings } from '../demo/readerSettings'
import type { ScanRoutes } from '../navigation'
import { recordKinds } from '../nfc/ndefRecordView'
import { chipName, clockTime, describeUid, tagFamily } from '../nfc/tagInfo'
import { colors } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { Button, Card, Chip, IconButton, Pill, Pressable } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { ApiLensButton, Screen, ScreenHeader } from '../ui/Screen'
import { Line, Paragraph } from '../ui/Typography'

const STAGE_WIDTH = 220
const HERO_HEIGHT = 320
const PHONE = { left: (STAGE_WIDTH - 104) / 2, top: 18, width: 104, height: 214 }

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** Where to draw the antenna on the phone outline, as fractions of its width and height. */
function antennaPoint(antenna: NfcAntennaInfo | undefined): { x: number; y: number } {
  const first = antenna?.antennas[0]
  if (antenna === undefined || first === undefined || antenna.deviceWidth <= 0 || antenna.deviceHeight <= 0) {
    // iPhones read at the top edge. Android phones without antenna info usually read on the upper back.
    return isIOS ? { x: 0.5, y: 0.06 } : { x: 0.5, y: 0.3 }
  }
  return { x: clamp(first.x / antenna.deviceWidth), y: clamp(first.y / antenna.deviceHeight) }
}

function describeAntenna(antenna: NfcAntennaInfo | undefined): string {
  const first = antenna?.antennas[0]
  if (antenna === undefined || first === undefined) {
    return isIOS ? 'Near the top edge of the iPhone' : 'Antenna position unknown on this phone'
  }
  const more = antenna.antennas.length > 1 ? ` (+${antenna.antennas.length - 1})` : ''
  return `antenna (${first.x}, ${first.y}) mm${more} · device ${antenna.deviceWidth} × ${antenna.deviceHeight} mm`
}

function AntennaHero({ isArmed, title }: { isArmed: boolean; title: string }) {
  const antenna = useMemo(() => Nfc.getAntennaInfo(), [])
  const point = antennaPoint(antenna)
  const centerX = PHONE.left + point.x * PHONE.width
  const centerY = PHONE.top + point.y * PHONE.height
  const ring = (size: number) => ({
    position: 'absolute' as const,
    left: centerX - size / 2,
    top: centerY - size / 2,
    width: size,
    height: size,
  })
  return (
    <Card radius={24} layout={{ height: HERO_HEIGHT, overflow: 'hidden' }}>
      <View layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: HERO_HEIGHT, alignItems: 'center' }}>
        <View layout={{ width: STAGE_WIDTH, height: HERO_HEIGHT }}>
          <View
            layout={{ position: 'absolute', ...PHONE, borderWidth: 2 }}
            style={{ cornerRadius: 20, borderColor: colors.strongBorder }}
          />
          <View
            layout={{ position: 'absolute', left: PHONE.left + 39, top: PHONE.top + 10, width: 26, height: 4 }}
            style={{ cornerRadius: 2, background: colors.strongBorder }}
          />
          <View
            layout={{ ...ring(100), borderWidth: 1 }}
            style={{ cornerRadius: 50, borderColor: isArmed ? 'rgba(255, 90, 11, 0.35)' : 'rgba(255, 90, 11, 0.16)' }}
          />
          <View
            layout={{ ...ring(60), borderWidth: 1.5 }}
            style={{ cornerRadius: 30, borderColor: isArmed ? 'rgba(255, 90, 11, 0.6)' : 'rgba(255, 90, 11, 0.3)' }}
          />
          <View layout={ring(26)} style={{ cornerRadius: 13, background: 'rgba(255, 90, 11, 0.22)' }} />
          <View layout={ring(12)} style={{ cornerRadius: 6, background: colors.accent }} />
        </View>
      </View>
      <View layout={{ position: 'absolute', left: 16, right: 16, bottom: 16, alignItems: 'center', gap: 4 }}>
        <Paragraph fontSize={15} fontWeight="medium" lineHeight={20} textAlign="center">
          {title}
        </Paragraph>
        <Paragraph fontSize={12} lineHeight={16} color={colors.textMuted} textAlign="center">
          {describeAntenna(antenna)}
        </Paragraph>
        <ApiLabel textAlign="center">Nfc.getAntennaInfo()</ApiLabel>
      </View>
    </Card>
  )
}

export function ScanScreen() {
  const navigation = useNavigation<StackNavigationProp<ScanRoutes>>()
  const { adapter, settings, isScanning, toggleScanning, isReaderActive, snapshot } = useNfcDemo()

  const adapterPill = !adapter.isSupported
    ? { label: 'No NFC', background: colors.raised, color: colors.textMuted, dot: colors.inactiveDot }
    : adapter.isEnabled
      ? { label: 'NFC on', background: colors.successSoft, color: colors.successText, dot: colors.success }
      : { label: 'NFC off', background: colors.dangerSoft, color: colors.danger, dot: colors.danger }
  const readerPill = isReaderActive
    ? { label: 'Reader armed', background: colors.accentSoft, color: colors.accentText, dot: colors.accent }
    : { label: 'Reader off', background: colors.raised, color: colors.textMuted, dot: colors.inactiveDot }

  let heroTitle = isReaderActive ? 'Listening… hold a tag over the dot' : 'Start scanning, then hold a tag here'
  if (!adapter.isSupported) heroTitle = 'This device cannot read NFC tags'
  else if (!adapter.isEnabled) heroTitle = 'Turn NFC on to scan'

  let action = (
    <Button
      title={isScanning ? 'Stop scanning' : 'Start scanning'}
      variant={isScanning ? 'secondary' : 'primary'}
      icon="scan"
      onPress={toggleScanning}
    />
  )
  let actionApi = 'useNfcReaderSession(options, onTag, { enabled })'
  if (!adapter.isSupported) {
    action = <Button title="NFC not available" icon="scan" onPress={toggleScanning} disabled />
    actionApi = 'Nfc.isSupported'
  } else if (!adapter.isEnabled) {
    // iOS cannot turn NFC off, so only Android gets here.
    action = <Button title="Open NFC settings" icon="sliders" onPress={() => Nfc.openSettings()} />
    actionApi = 'Nfc.openSettings()'
  }

  return (
    <Screen gap={12}>
      <ScreenHeader
        title="Scan"
        actions={
          <>
            <ApiLensButton />
            <IconButton icon="sliders" onPress={() => navigation.navigate('ReaderOptions')} />
          </>
        }
      />

      <View layout={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Pill {...adapterPill} />
        <Pill {...readerPill} />
        <ApiLabel layout={{ marginLeft: 'auto' }}>useNfcAdapterState()</ApiLabel>
      </View>

      <AntennaHero isArmed={isReaderActive} title={heroTitle} />

      <View layout={{ gap: 6 }}>
        {action}
        <ApiLabel layout={{ alignSelf: 'center' }} textAlign="center">
          {actionApi}
        </ApiLabel>
      </View>

      <Pressable
        onPress={() => navigation.navigate('ReaderOptions')}
        layout={{
          minHeight: 52,
          paddingVertical: 8,
          paddingLeft: 14,
          paddingRight: 12,
          borderWidth: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
        style={{ cornerRadius: 16, background: colors.surface, borderColor: colors.surfaceBorder }}
      >
        <Line fontSize={13} color={colors.textMuted}>
          Reader
        </Line>
        <View layout={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {summarizeSettings(settings).map((label) => (
            <Chip key={label} label={label} />
          ))}
        </View>
        <Icon name="chevronRight" color={colors.textSubtle} size={18} />
      </Pressable>

      {/* Android lets the user turn NFC off, and apps cannot turn it on themselves. iOS has no such setting. */}
      {isIOS || !adapter.isSupported ? null : (
        <Pressable
          onPress={() => Nfc.openSettings()}
          layout={{
            minHeight: 52,
            paddingVertical: 10,
            paddingLeft: 14,
            paddingRight: 12,
            borderWidth: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
          style={{ cornerRadius: 16, background: colors.surface, borderColor: colors.surfaceBorder }}
        >
          <View layout={{ flex: 1, gap: 2 }}>
            <Line fontSize={14}>NFC settings</Line>
            <Paragraph fontSize={12} lineHeight={16} color={colors.textMuted}>
              Turn NFC on or off in the system settings.
            </Paragraph>
            <ApiLabel>Nfc.openSettings()</ApiLabel>
          </View>
          <Icon name="launch" color={colors.textSubtle} size={18} />
        </Pressable>
      )}

      {snapshot === undefined ? (
        <Card layout={{ minHeight: 64, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            style={{ cornerRadius: 12, background: colors.raised }}
          >
            <Icon name="tag" color={colors.textSubtle} />
          </View>
          <View layout={{ flex: 1, gap: 3, paddingVertical: 12 }}>
            <Line fontSize={14} fontWeight="medium">
              No tag yet
            </Line>
            <Paragraph fontSize={12} color={colors.textMuted}>
              {isIOS
                ? 'Tags you scan, or that each action scans, show up here.'
                : 'The last tag you scan shows up here.'}
            </Paragraph>
          </View>
        </Card>
      ) : (
        <Pressable
          onPress={() => navigation.navigate('TagInspector')}
          layout={{
            minHeight: 64,
            paddingHorizontal: 12,
            borderWidth: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
          style={{ cornerRadius: 16, background: colors.surface, borderColor: colors.surfaceBorder }}
        >
          <View
            layout={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
            style={{ cornerRadius: 12, background: colors.accentSoft }}
          >
            <Icon name="tag" color={colors.accentText} />
          </View>
          <View layout={{ flex: 1, gap: 3, paddingVertical: 12 }}>
            <Line fontSize={14} fontWeight="medium">
              {describeUid(snapshot.tag)}
            </Line>
            <Line fontSize={12} color={colors.textMuted}>
              {[
                snapshot.version === undefined ? tagFamily(snapshot.tag) : chipName(snapshot.version),
                snapshot.message === undefined ? undefined : recordKinds(snapshot.message.records),
                clockTime(snapshot.discoveredAt),
              ]
                .filter((part) => part !== undefined)
                .join(' · ')}
            </Line>
          </View>
          <Icon name="chevronRight" color={colors.textSubtle} size={18} />
        </Pressable>
      )}
    </Screen>
  )
}
