import type { ReactNode } from 'react'
import { View, type ColorValue, type ViewProps } from 'nitro-ui-renderer'
import { colors } from '../theme'
import { Icon, type IconName } from './Icon'
import { Line } from './Typography'
import { usePress } from './usePress'

type Layout = ViewProps['layout']
type Style = ViewProps['style']

// NitroUI 0.4 on Android can measure a medium-weight label narrower than it draws, so a label sized to its text
// ends in an ellipsis ("Errors" became "Erro…"). Labels sized to their text therefore use semibold.

interface PressableProps {
  onPress?: () => void
  disabled?: boolean
  layout?: Layout
  style?: Style
  children?: ReactNode
}

/** A view that calls `onPress` on a tap. A disabled one dims and ignores taps. */
export function Pressable({ onPress, disabled = false, layout, style, children }: PressableProps) {
  const gestures = usePress(disabled ? undefined : onPress)
  return (
    <View
      layout={layout}
      style={disabled ? { ...style, opacity: 0.45 } : style}
      gestureRecognizers={onPress === undefined ? undefined : gestures}
    >
      {children}
    </View>
  )
}

interface IconButtonProps {
  icon: IconName
  onPress: () => void
  isActive?: boolean
}

/** A 44-point round header button. Active, it takes the API lens blue. */
export function IconButton({ icon, onPress, isActive = false }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      layout={{ width: 44, height: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
      style={{
        cornerRadius: 22,
        background: isActive ? colors.codeSoft : colors.surface,
        borderColor: isActive ? colors.codeBorder : colors.raisedBorder,
      }}
    >
      <Icon name={icon} color={isActive ? colors.code : colors.text} />
    </Pressable>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'outline'

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IconName
  disabled?: boolean
}

const buttonVariants: Record<
  ButtonVariant,
  { height: number; background: ColorValue; border: ColorValue; text: ColorValue }
> = {
  primary: { height: 56, background: colors.accent, border: colors.accent, text: colors.onAccent },
  secondary: { height: 56, background: colors.raised, border: colors.strongBorder, text: colors.text },
  outline: { height: 48, background: 'transparent', border: colors.accent, text: colors.accentText },
}

/** A full-width pill button. */
export function Button({ title, onPress, variant = 'primary', icon, disabled = false }: ButtonProps) {
  const look = buttonVariants[variant]
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      layout={{
        height: look.height,
        borderWidth: variant === 'outline' ? 1.5 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 20,
      }}
      style={{ cornerRadius: look.height / 2, background: look.background, borderColor: look.border }}
    >
      {icon === undefined ? null : <Icon name={icon} color={look.text} size={22} />}
      <Line fontSize={variant === 'outline' ? 15 : 16} fontWeight="semibold" color={look.text}>
        {title}
      </Line>
    </Pressable>
  )
}

interface SwitchProps {
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}

/** An on/off switch drawn with views, sized like the platform switches. */
export function Switch({ value, onChange, disabled = false }: SwitchProps) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      layout={{ width: 51, height: 31, flexShrink: 0 }}
      style={{ cornerRadius: 15.5, background: value ? colors.accent : colors.strongBorder }}
    >
      <View
        layout={{ position: 'absolute', top: 2, left: value ? 22 : 2, width: 27, height: 27 }}
        style={{ cornerRadius: 13.5, background: '#FFFFFF' }}
      />
    </Pressable>
  )
}

interface SegmentedOption<Value> {
  label: string
  value: Value
}

interface SegmentedProps<Value> {
  options: SegmentedOption<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** Sizes each segment to its label instead of sharing the width equally. */
  compact?: boolean
  disabled?: boolean
}

/** A row of mutually exclusive choices. */
export function Segmented<Value>({
  options,
  value,
  onChange,
  compact = false,
  disabled = false,
}: SegmentedProps<Value>) {
  return (
    <View
      layout={{ flexDirection: 'row', gap: 2, padding: 2 }}
      style={{ cornerRadius: 10, background: colors.sunken, opacity: disabled ? 0.45 : 1 }}
    >
      {options.map((option) => {
        const isSelected = option.value === value
        return (
          <Pressable
            key={option.label}
            onPress={disabled ? undefined : () => onChange(option.value)}
            layout={{
              flex: compact ? undefined : 1,
              height: compact ? 32 : 34,
              paddingHorizontal: 12,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            style={{ cornerRadius: 8, background: isSelected ? colors.strongBorder : 'transparent' }}
          >
            <Line fontSize={13} fontWeight="semibold" color={isSelected ? colors.text : colors.textMuted}>
              {option.label}
            </Line>
          </Pressable>
        )
      })}
    </View>
  )
}

interface PillProps {
  label: string
  background: ColorValue
  color: ColorValue
  dot: ColorValue
}

/** A status pill with a colored dot. */
export function Pill({ label, background, color, dot }: PillProps) {
  return (
    <View
      layout={{ height: 30, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}
      style={{ cornerRadius: 15, background }}
    >
      <View layout={{ width: 7, height: 7 }} style={{ cornerRadius: 3.5, background: dot }} />
      <Line fontSize={13} fontWeight="semibold" color={color}>
        {label}
      </Line>
    </View>
  )
}

interface ChipProps {
  label: string
  outlined?: boolean
  background?: ColorValue
  color?: ColorValue
}

/** A small label such as a technology name or an option summary. */
export function Chip({ label, outlined = false, background = colors.raised, color = colors.text }: ChipProps) {
  return (
    <View
      layout={{ paddingVertical: 4, paddingHorizontal: 8, borderWidth: outlined ? 1 : 0, flexShrink: 0 }}
      style={{
        cornerRadius: 8,
        background: outlined ? 'transparent' : background,
        borderColor: outlined ? colors.strongBorder : undefined,
      }}
    >
      <Line fontSize={12} fontWeight="semibold" color={color}>
        {label}
      </Line>
    </View>
  )
}

/** Marks a setting that only one platform uses. */
export function PlatformBadge({ platform }: { platform: 'iOS' | 'Android' }) {
  return (
    <View
      layout={{ paddingVertical: 2, paddingHorizontal: 6, flexShrink: 0 }}
      style={{ cornerRadius: 6, background: colors.raisedBorder }}
    >
      <Line fontSize={10} fontWeight="semibold" color={colors.textSoft}>
        {platform.toUpperCase()}
      </Line>
    </View>
  )
}

/** A colored square and its label, for chart and memory-map legends. */
export function LegendItem({ color, label }: { color: ColorValue; label: string }) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View layout={{ width: 8, height: 8 }} style={{ cornerRadius: 2, background: color }} />
      <Line fontSize={12} color={colors.textMuted}>
        {label}
      </Line>
    </View>
  )
}

interface CardProps {
  children: ReactNode
  layout?: Layout
  /** Defaults to the surface color. */
  background?: ColorValue
  borderColor?: ColorValue
  radius?: number
}

/** A bordered, rounded container. */
export function Card({
  children,
  layout,
  background = colors.surface,
  borderColor = colors.surfaceBorder,
  radius = 16,
}: CardProps) {
  return (
    <View layout={{ borderWidth: 1, ...layout }} style={{ cornerRadius: radius, background, borderColor }}>
      {children}
    </View>
  )
}
