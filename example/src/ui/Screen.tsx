import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Platform } from 'nitro-ui-core'
import {
  Keyboard,
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
  type ScrollEvent,
} from 'nitro-ui-renderer'
import { colors, screenPadding } from '../theme'
import { useApiLens } from './ApiLens'
import { IconButton } from './controls'
import { Line } from './Typography'

// On iOS a single-line TextInput's Return key does nothing, and NitroUI offers no return key type or keyboard
// dismiss mode, so pages close the keyboard with Keyboard.dismiss() on the gestures iOS users expect: a tap outside
// the field and a downward drag. Android's keyboard has its own key to hide it.
const closesKeyboardOnGestures = Platform.OS === 'ios'
/** How far a downward drag must move the content before it closes the keyboard, in points. */
const DISMISS_DRAG_DISTANCE = 12

function closeKeyboard() {
  Keyboard.dismiss().catch(() => undefined)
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
 * add the insets again. On iOS, a tap on the page or a downward drag closes an open keyboard.
 */
export function Screen({ children, gap = 14, topPadding = 12, background = colors.background }: ScreenProps) {
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const isKeyboardOpen = keyboardInset > 0

  // The tap only begins while the keyboard is open, so otherwise every tap reaches the page as before.
  const isKeyboardOpenRef = useRef(isKeyboardOpen)
  useEffect(() => {
    isKeyboardOpenRef.current = isKeyboardOpen
  })
  const dismissTap = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.gestureRecognizerShouldBegin = () => isKeyboardOpenRef.current
    tap.onTap = closeKeyboard
    return [tap]
  }, [])

  // The furthest the content has scrolled since the keyboard opened. UIKit may scroll it up to reveal the focused
  // field, so only scrolling back down from there counts as the user dragging the page down.
  const scrollPeak = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!isKeyboardOpen) scrollPeak.current = undefined
  }, [isKeyboardOpen])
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
    <ScrollView
      layout={{ flex: 1 }}
      style={{ background }}
      contentInsetAdjustmentBehavior="never"
      gestureRecognizers={closesKeyboardOnGestures ? dismissTap : undefined}
      onScroll={closesKeyboardOnGestures && isKeyboardOpen ? closeOnDragDown : undefined}
    >
      <ScrollViewContent
        layout={{
          paddingTop: insets.top + topPadding,
          paddingBottom: insets.bottom + keyboardInset + 24,
          paddingLeft: insets.left + screenPadding,
          paddingRight: insets.right + screenPadding,
          gap,
        }}
      >
        {children}
      </ScrollViewContent>
    </ScrollView>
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
