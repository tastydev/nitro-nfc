import { createContext, use, useMemo, useState, type ReactNode } from 'react'
import type { TextProps } from 'nitro-ui-renderer'
import { colors } from '../theme'
import { Paragraph } from './Typography'

interface ApiLens {
  isOn: boolean
  toggle: () => void
}

const ApiLensContext = createContext<ApiLens>({ isOn: false, toggle: () => undefined })

/** Holds the API lens switch, which labels controls with the `nitro-nfc` call behind them. */
export function ApiLensProvider({ children }: { children: ReactNode }) {
  const [isOn, setIsOn] = useState(true)
  const value = useMemo(() => ({ isOn, toggle: () => setIsOn((previous) => !previous) }), [isOn])
  return <ApiLensContext value={value}>{children}</ApiLensContext>
}

export function useApiLens(): ApiLens {
  return use(ApiLensContext)
}

interface ApiLabelProps {
  children: string
  layout?: TextProps['layout']
  textAlign?: TextProps['textAlign']
}

/** The `nitro-nfc` call behind a control. Renders nothing while the API lens is off. */
export function ApiLabel({ children, layout, textAlign }: ApiLabelProps) {
  const { isOn } = useApiLens()
  if (!isOn) return null
  return (
    <Paragraph fontSize={11} lineHeight={15} color={colors.code} textAlign={textAlign} layout={layout}>
      {children}
    </Paragraph>
  )
}
