import { useEffect, useMemo, useRef } from 'react'
import { TapGestureRecognizer, Text, useColorScheme, View } from 'nitro-ui-renderer'

interface NfcButtonProps {
  title: string
  onPress: () => void
  disabled?: boolean
}

/** A rounded text button for the NFC demo screen. */
export function NfcButton({ title, onPress, disabled = false }: NfcButtonProps) {
  const colorScheme = useColorScheme()
  const onPressRef = useRef(onPress)
  const disabledRef = useRef(disabled)
  useEffect(() => {
    onPressRef.current = onPress
    disabledRef.current = disabled
  })
  const gestures = useMemo(() => {
    const gesture = new TapGestureRecognizer()
    gesture.onTap = () => {
      if (!disabledRef.current) onPressRef.current()
    }
    return [gesture]
  }, [])
  const textColor = colorScheme === 'dark' ? 'white' : 'black'
  return (
    <View
      style={{ cornerRadius: 12, background: 'rgba(120, 120, 128, 0.16)', opacity: disabled ? 0.4 : 1 }}
      layout={{ paddingVertical: 10, paddingHorizontal: 14 }}
      gestureRecognizers={gestures}
    >
      <Text color={textColor}>{title}</Text>
    </View>
  )
}
