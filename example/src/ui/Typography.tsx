import { Text, type TextProps } from 'nitro-ui-renderer'
import { colors } from '../theme'

type TextStyleProps = Omit<TextProps, 'numberOfLines' | 'iosRenderer' | 'children' | 'color'> & {
  children?: string | string[]
  color?: TextProps['color']
}

/** One line of text, truncated at the end. iOS draws it with Core Text. */
export function Line({ color = colors.text, ...props }: TextStyleProps) {
  return <Text {...props} color={color} numberOfLines={1} iosRenderer="core-text" />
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
