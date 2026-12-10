import { getNfcErrorCode, NfcTechnology, type NfcErrorCode, type NfcIoTiming } from 'nitro-nfc'
import type { IconName } from '../ui/Icon'

/** The filter group an activity event belongs to. `system` events show only under All. */
export type ActivityKind = 'tag' | 'action' | 'timing' | 'error' | 'system'

export interface ActivityEvent {
  id: number
  kind: ActivityKind
  icon: IconName
  title: string
  /** When it happened, such as `14:32:08`. */
  time: string
  detail?: string
  /** The `nitro-nfc` error code, shown as a badge. */
  code?: NfcErrorCode
  /** The `nitro-nfc` call behind the event, for the API lens. */
  api?: string
}

export type NewActivityEvent = Omit<ActivityEvent, 'id' | 'time'>

/** An error's message without the `[nitro-nfc:<code>]` prefix, which the event shows as a badge. */
export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^\[nitro-nfc:[a-z-]+\]\s*/, '')
}

export function errorEvent(title: string, error: unknown): NewActivityEvent {
  return {
    kind: 'error',
    icon: 'cross',
    title,
    code: getNfcErrorCode(error),
    detail: errorMessage(error),
    api: 'getNfcErrorCode(error)',
  }
}

export function timingEvent(timing: NfcIoTiming): NewActivityEvent {
  const frames = timing.frameDurationsMs.length
  const parts = [`queued ${timing.queuedMs.toFixed(2)} ms`, `${timing.durationMs.toFixed(1)} ms on NFC thread`]
  if (frames > 0) parts.push(`${frames} frame${frames === 1 ? '' : 's'}`)
  if (!timing.succeeded) parts.push('failed')
  return {
    kind: 'timing',
    icon: 'clock',
    title: `${NfcTechnology[timing.technology] ?? 'Tag'}.${timing.operation}`,
    detail: parts.join(' · '),
    api: 'Nfc.addOnIoTimingListener(listener)',
  }
}
