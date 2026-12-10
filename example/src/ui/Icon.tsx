import { Image, type ColorValue } from 'nitro-ui-renderer'
import activity from '../assets/icons/activity.svg'
import check from '../assets/icons/check.svg'
import chevronLeft from '../assets/icons/chevron-left.svg'
import chevronRight from '../assets/icons/chevron-right.svg'
import clock from '../assets/icons/clock.svg'
import code from '../assets/icons/code.svg'
import cross from '../assets/icons/cross.svg'
import inbox from '../assets/icons/inbox.svg'
import lab from '../assets/icons/lab.svg'
import launch from '../assets/icons/launch.svg'
import refresh from '../assets/icons/refresh.svg'
import scan from '../assets/icons/scan.svg'
import sliders from '../assets/icons/sliders.svg'
import tag from '../assets/icons/tag.svg'
import write from '../assets/icons/write.svg'

/** Stroke icons drawn on a 24-point grid. Android tab icons reuse them; iOS tabs use SF Symbols. */
export const icons = {
  activity,
  check,
  chevronLeft,
  chevronRight,
  clock,
  code,
  cross,
  inbox,
  lab,
  launch,
  refresh,
  scan,
  sliders,
  tag,
  write,
}

export type IconName = keyof typeof icons

interface IconProps {
  name: IconName
  color: ColorValue
  size?: number
}

export function Icon({ name, color, size = 20 }: IconProps) {
  return (
    <Image
      image={icons[name]}
      resizeMode="contain"
      layout={{ width: size, height: size }}
      style={{ tintColor: color }}
      isUserInteractionEnabled={false}
    />
  )
}
