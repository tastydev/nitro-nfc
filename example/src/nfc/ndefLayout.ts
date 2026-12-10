/** What one byte of an encoded NDEF message is. */
export type NdefByteRole = 'header' | 'length' | 'type' | 'payload'

export interface NdefLayout {
  /** One role per byte of the message. */
  roles: NdefByteRole[]
  /** The first record's header decoded, such as `D1 → MB ME SR · TNF 1 Well-known · type T`. */
  summary: string
}

const flagNames: [number, string][] = [
  [0x80, 'MB'],
  [0x40, 'ME'],
  [0x20, 'CF'],
  [0x10, 'SR'],
  [0x08, 'IL'],
]
const formatNames = ['Empty', 'Well-known', 'MIME', 'Absolute URI', 'External', 'Unknown', 'Unchanged', 'Reserved']
const uriPrefixes: Record<number, string> = {
  0: 'none',
  1: 'http://www.',
  2: 'https://www.',
  3: 'http://',
  4: 'https://',
  5: 'tel:',
  6: 'mailto:',
}

interface RecordHeader {
  flags: number
  type: string
  payloadStart: number
  payloadEnd: number
}

/** Marks the bytes of the records in `bytes[start, end)` and returns their headers. Nested Smart Poster messages are marked too. */
function markRecords(
  bytes: Uint8Array,
  start: number,
  end: number,
  roles: NdefByteRole[],
  nested: boolean,
): RecordHeader[] {
  const headers: RecordHeader[] = []
  let offset = start
  const mark = (from: number, to: number, role: NdefByteRole) => {
    for (let index = from; index < Math.min(to, end); index++) roles[index] = role
  }
  while (offset + 2 < end) {
    const flags = bytes[offset] ?? 0
    const typeLength = bytes[offset + 1] ?? 0
    mark(offset, offset + 1, 'header')
    let cursor = offset + 1
    const isShort = (flags & 0x10) !== 0
    const hasId = (flags & 0x08) !== 0
    const lengthBytes = 1 + (isShort ? 1 : 4) + (hasId ? 1 : 0)
    mark(cursor, cursor + lengthBytes, 'length')
    let payloadLength = 0
    if (isShort) {
      payloadLength = bytes[cursor + 1] ?? 0
    } else {
      for (let index = 1; index <= 4; index++) payloadLength = payloadLength * 256 + (bytes[cursor + index] ?? 0)
    }
    const idLength = hasId ? (bytes[cursor + lengthBytes - 1] ?? 0) : 0
    cursor += lengthBytes
    const type = String.fromCharCode(...bytes.subarray(cursor, cursor + typeLength))
    // The record id is metadata of the type, so it shares the type's color.
    mark(cursor, cursor + typeLength + idLength, 'type')
    cursor += typeLength + idLength
    const payloadEnd = Math.min(cursor + payloadLength, end)
    headers.push({ flags, type, payloadStart: cursor, payloadEnd })
    if (!nested && (flags & 0x07) === 1 && type === 'Sp') {
      markRecords(bytes, cursor, payloadEnd, roles, true)
    } else {
      mark(cursor, payloadEnd, 'payload')
    }
    offset = payloadEnd
    if ((flags & 0x40) !== 0) break
  }
  return headers
}

/** Splits an encoded NDEF message into header, length, type and payload bytes for display. */
export function describeNdefLayout(message: ArrayBuffer): NdefLayout {
  const bytes = new Uint8Array(message)
  const roles: NdefByteRole[] = Array.from(bytes, () => 'payload')
  const headers = markRecords(bytes, 0, bytes.length, roles, false)
  const first = headers[0]
  if (first === undefined) return { roles, summary: '' }
  const flags = flagNames
    .filter(([mask]) => (first.flags & mask) !== 0)
    .map(([, name]) => name)
    .join(' ')
  const format = first.flags & 0x07
  const parts = [
    `${first.flags.toString(16).toUpperCase().padStart(2, '0')} → ${flags}`,
    `TNF ${format} ${formatNames[format]}`,
    `type ${first.type}`,
  ]
  if (format === 1 && first.type === 'U') {
    const prefix = bytes[first.payloadStart] ?? 0
    const name = uriPrefixes[prefix] ?? 'other'
    parts.push(`prefix ${prefix.toString(16).toUpperCase().padStart(2, '0')} = ${name}`)
  }
  if (format === 1 && first.type === 'Sp') {
    const nested = markRecords(bytes, first.payloadStart, first.payloadEnd, [...roles], true)
    parts.push(`${nested.length} nested record${nested.length === 1 ? '' : 's'}`)
  }
  if (headers.length > 1) parts.push(`${headers.length} records`)
  return { roles, summary: parts.join(' · ') }
}

/** The character a byte shows under its hex value: printable ASCII, `␣` for a space, else nothing. */
export function byteCharacter(byte: number): string {
  if (byte === 0x20) return '␣'
  if (byte > 0x20 && byte < 0x7f) return String.fromCharCode(byte)
  return ''
}
