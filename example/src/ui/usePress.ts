import { useEffect, useMemo, useRef } from 'react'
import { TapGestureRecognizer } from 'nitro-ui-renderer'

/**
 * Returns gesture recognizers that call the latest `onPress` on a tap. The recognizer stays attached across
 * renders, so a changing callback does not re-create native state. Pass `undefined` to ignore taps.
 */
export function usePress(onPress: (() => void) | undefined): TapGestureRecognizer[] {
  const onPressRef = useRef(onPress)
  useEffect(() => {
    onPressRef.current = onPress
  })
  return useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => onPressRef.current?.()
    return [tap]
  }, [])
}
