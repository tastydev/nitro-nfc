import { Platform } from 'nitro-ui-core'
import { Text, type TextProps } from 'nitro-ui-renderer'
import { colors } from '../theme'

type TextStyleProps = Omit<TextProps, 'numberOfLines' | 'iosRenderer' | 'children' | 'color'> & {
  children?: string | string[]
  color?: TextProps['color']
}

// Android ellipsizes a one-line label whose box is even a fraction of a pixel narrower than its text, and the layout
// engine can take a pixel off a box when it snaps a centered position to the pixel grid ("Start scanning" became
// "Start scanni…"). A trailing hair space makes the label measure a few pixels wider, and Android leaves trailing
// spaces out when it checks whether a line fits, so the text keeps that slack.
const lineEnd = Platform.OS === 'android' ? ' ' : ''

/** One line of text, truncated at the end. iOS draws it with Core Text. */
export function Line({ color = colors.text, children, ...props }: TextStyleProps) {
  const text = Array.isArray(children) ? children.join('') : (children ?? '')
  return (
    <Text {...props} color={color} numberOfLines={1} iosRenderer="core-text">
      {text + lineEnd}
    </Text>
  )
}

/** Text that wraps to the available width, up to `numberOfLines` when set. */
export function Paragraph({ color = colors.text, ...props }: TextStyleProps & { numberOfLines?: number }) {
  return <Text {...props} color={color} iosRenderer="label" />
}

/** The uppercase caption above a group of settings. */
export function Caption({ children }: { children: string }) {
  return (
    <Line fontSize={12} fontWeight="semibold" color={colors.textSubtle}>
      {children.toUpperCase()}
    </Line>
  )
}
