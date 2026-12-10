import { useState } from 'react'
import { ScrollView, ScrollViewContent, useSafeAreaInsets, View, type ColorValue } from 'nitro-ui-renderer'
import type { ActivityEvent, ActivityKind } from '../demo/activity'
import { useActivity } from '../demo/NfcDemoProvider'
import { colors, screenPadding } from '../theme'
import { ApiLabel } from '../ui/ApiLens'
import { Pressable } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { ApiLensButton, ScreenHeader } from '../ui/Screen'
import { Line, Paragraph } from '../ui/Typography'

type Filter = 'all' | Exclude<ActivityKind, 'system'>

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'tag', label: 'Tags' },
  { value: 'action', label: 'Actions' },
  { value: 'timing', label: 'Timing' },
  { value: 'error', label: 'Errors' },
]

const kindColors: Record<ActivityKind, { tint: ColorValue; color: ColorValue }> = {
  tag: { tint: colors.accentSoft, color: colors.accentText },
  action: { tint: colors.successSoft, color: colors.successText },
  timing: { tint: 'rgba(138, 180, 255, 0.12)', color: colors.code },
  error: { tint: colors.dangerSoft, color: colors.danger },
  system: { tint: colors.raised, color: colors.textSoft },
}

function FilterChip({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      layout={{
        height: 34,
        paddingHorizontal: 11,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
      style={{
        cornerRadius: 17,
        background: isSelected ? colors.text : colors.surface,
        borderColor: isSelected ? colors.text : colors.raisedBorder,
      }}
    >
      <Line fontSize={13} fontWeight="semibold" color={isSelected ? colors.background : colors.textSoft}>
        {label}
      </Line>
    </Pressable>
  )
}

function EventRow({ event, isLast }: { event: ActivityEvent; isLast: boolean }) {
  const look = kindColors[event.kind]
  return (
    <View layout={{ flexDirection: 'row', gap: 12 }}>
      <View layout={{ width: 32, alignItems: 'center' }}>
        <View
          layout={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
          style={{ cornerRadius: 16, background: look.tint }}
        >
          <Icon name={event.icon} color={look.color} size={16} />
        </View>
        {isLast ? null : <View layout={{ flex: 1, width: 2, minHeight: 10 }} style={{ background: '#1F2229' }} />}
      </View>
      <View layout={{ flex: 1, paddingTop: 5, paddingBottom: 16, gap: 3 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Paragraph fontSize={14} fontWeight="semibold" lineHeight={18} layout={{ flex: 1 }}>
            {event.title}
          </Paragraph>
          <Line fontSize={11} color={colors.textSubtle}>
            {event.time}
          </Line>
        </View>
        {event.code === undefined && event.detail === undefined ? null : (
          <View layout={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            {event.code === undefined ? null : (
              <View
                layout={{ paddingVertical: 2, paddingHorizontal: 6 }}
                style={{ cornerRadius: 6, background: colors.dangerSoft }}
              >
                <Line fontSize={11} color={colors.danger}>
                  {event.code}
                </Line>
              </View>
            )}
            {event.detail === undefined ? null : (
              <Paragraph fontSize={13} lineHeight={18} color={colors.textSoft}>
                {event.detail}
              </Paragraph>
            )}
          </View>
        )}
        {event.api === undefined ? null : <ApiLabel>{event.api}</ApiLabel>}
      </View>
    </View>
  )
}

/** A feed of tags, actions, timings and errors, newest first. */
export function ActivityScreen() {
  const insets = useSafeAreaInsets()
  const { events, clear } = useActivity()
  const [filter, setFilter] = useState<Filter>('all')
  const shown = filter === 'all' ? events : events.filter((event) => event.kind === filter)
  const horizontal = { paddingLeft: insets.left + screenPadding, paddingRight: insets.right + screenPadding }

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.background }}>
      <View layout={{ ...horizontal, paddingTop: insets.top + 12, paddingBottom: 14, gap: 12 }}>
        <ScreenHeader
          title="Activity"
          actions={
            <>
              <ApiLensButton />
              <Pressable
                onPress={clear}
                disabled={events.length === 0}
                layout={{ height: 44, paddingHorizontal: 14, borderWidth: 1, justifyContent: 'center' }}
                style={{ cornerRadius: 22, background: colors.surface, borderColor: colors.raisedBorder }}
              >
                <Line fontSize={14} fontWeight="semibold">
                  Clear
                </Line>
              </Pressable>
            </>
          }
        />
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {filters.map((item) => (
            <FilterChip
              key={item.value}
              label={item.label}
              isSelected={filter === item.value}
              onPress={() => setFilter(item.value)}
            />
          ))}
        </View>
      </View>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent layout={{ ...horizontal, paddingBottom: insets.bottom + 24 }}>
          {shown.length === 0 ? (
            <Paragraph fontSize={14} lineHeight={20} color={colors.textMuted} layout={{ paddingTop: 8 }}>
              {events.length === 0
                ? 'Nothing yet. Scanned tags, actions, I/O timings and errors show up here.'
                : 'No events of this kind yet.'}
            </Paragraph>
          ) : (
            shown.map((event, index) => <EventRow key={event.id} event={event} isLast={index === shown.length - 1} />)
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
