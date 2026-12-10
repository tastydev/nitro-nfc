import { useEffect, useRef, type ReactNode } from 'react'
import { Platform } from 'nitro-ui-core'
import {
  Keyboard,
  ScrollView,
  ScrollViewContent,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
  type ScrollEvent,
} from 'nitro-ui-renderer'
import { colors, screenPadding } from '../theme'
import { useApiLens } from './ApiLens'
import { IconButton, Pressable } from './controls'
import { Line } from './Typography'

// On iOS a single-line TextInput's Return key does nothing, and NitroUI offers no return key or dismiss mode,
// so pages close the keyboard themselves there. Android's keyboard has its own key to hide it.
const closesKeyboardItself = Platform.OS === 'ios'
const KEYBOARD_BAR_HEIGHT = 44
/** How far a downward drag must move the content before it closes the keyboard, in points. */
const DISMISS_DRAG_DISTANCE = 12

function closeKeyboard() {
  Keyboard.dismiss().catch(() => undefined)
}

/** A bar on top of the keyboard with a Done button, like the toolbars iOS apps put above it. */
function KeyboardDoneBar({ bottom }: { bottom: number }) {
  return (
    <View
      layout={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom,
        height: KEYBOARD_BAR_HEIGHT,
        paddingHorizontal: screenPadding,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}
      style={{ background: colors.raised }}
    >
      <View
        layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
        style={{ background: colors.raisedBorder }}
      />
      <Pressable
        onPress={closeKeyboard}
        layout={{ height: KEYBOARD_BAR_HEIGHT, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' }}
      >
        <Line fontSize={16} fontWeight="semibold" color={colors.accentText}>
          Done
        </Line>
      </Pressable>
    </View>
  )
}

interface ScreenProps {
  children: ReactNode
  gap?: number
  /** Space above the content, below the top safe-area inset. */
  topPadding?: number
  background?: string
}

/**
 * A scrolling page that pads for the safe area itself, including the tab bar and the keyboard, so iOS must not
 * add the insets again. On iOS, while the keyboard is open, a Done bar sits on top of it and dragging the page down
 * closes it.
 */
export function Screen({ children, gap = 14, topPadding = 12, background = colors.background }: ScreenProps) {
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const showsDoneBar = closesKeyboardItself && keyboardInset > 0

  // The furthest the content has scrolled since the keyboard opened. UIKit may scroll it up to reveal the focused
  // field, so only scrolling back down from there counts as the user dragging the page down.
  const scrollPeak = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!showsDoneBar) scrollPeak.current = undefined
  }, [showsDoneBar])
  const closeOnDragDown = (event: ScrollEvent) => {
    const offset = event.contentOffset.y
    const peak = scrollPeak.current
    if (peak === undefined || offset > peak) {
      scrollPeak.current = offset
    } else if (offset < peak - DISMISS_DRAG_DISTANCE) {
      scrollPeak.current = undefined
      closeKeyboard()
    }
  }

  return (
    <View layout={{ flex: 1 }} style={{ background }}>
      <ScrollView
        layout={{ flex: 1 }}
        style={{ background }}
        contentInsetAdjustmentBehavior="never"
        onScroll={showsDoneBar ? closeOnDragDown : undefined}
      >
        <ScrollViewContent
          layout={{
            paddingTop: insets.top + topPadding,
            paddingBottom: insets.bottom + keyboardInset + 24 + (showsDoneBar ? KEYBOARD_BAR_HEIGHT : 0),
            paddingLeft: insets.left + screenPadding,
            paddingRight: insets.right + screenPadding,
            gap,
          }}
        >
          {children}
        </ScrollViewContent>
      </ScrollView>
      {showsDoneBar ? <KeyboardDoneBar bottom={insets.bottom + keyboardInset} /> : null}
    </View>
  )
}

/** The API lens switch shown in every tab's header. */
export function ApiLensButton() {
  const lens = useApiLens()
  return <IconButton icon="code" onPress={lens.toggle} isActive={lens.isOn} />
}

interface ScreenHeaderProps {
  title: string
  /** Buttons at the trailing edge. */
  actions?: ReactNode
}

/** A tab's title under the package name. */
export function ScreenHeader({ title, actions }: ScreenHeaderProps) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
      <View layout={{ gap: 2, flexShrink: 1 }}>
        <Line fontSize={12} fontWeight="medium" color={colors.accentText}>
          nitro-nfc
        </Line>
        <Line fontSize={30} fontWeight="semibold">
          {title}
        </Line>
      </View>
      {actions === undefined ? null : <View layout={{ flexDirection: 'row', gap: 8 }}>{actions}</View>}
    </View>
  )
}

interface SectionHeaderProps {
  title: string
  /** A short note at the trailing edge, such as a count. */
  meta?: string
}

export function SectionHeader({ title, meta }: SectionHeaderProps) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
      <Line fontSize={18} fontWeight="semibold" layout={{ flexShrink: 0 }}>
        {title}
      </Line>
      {meta === undefined ? null : (
        <Line fontSize={13} color={colors.textMuted} layout={{ flexShrink: 1 }}>
          {meta}
        </Line>
      )}
    </View>
  )
}
