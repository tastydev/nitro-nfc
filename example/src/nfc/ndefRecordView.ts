import { NdefCodec, NdefTypeNameFormat, type NdefRecord } from 'nitro-nfc'

/** How the tag inspector shows one NDEF record. */
export interface NdefRecordView {
  /** A one-letter badge for the record kind. */
  glyph: string
  kind: string
  /** The type name format and type. */
  format: string
  value: string
  /** The `nitro-nfc` call that decoded the value, for the API lens. */
  api: string
}

const maxHexBytes = 24

function previewHex(payload: ArrayBuffer): string {
  const bytes = new Uint8Array(payload)
  if (bytes.length === 0) return '(no payload)'
  const shown = bytes.subarray(0, maxHexBytes).toHex().toUpperCase()
  return bytes.length > maxHexBytes ? `${shown}… (${bytes.length} bytes)` : shown
}

export function viewNdefRecord(record: NdefRecord): NdefRecordView {
  const text = NdefCodec.parseTextRecord(record)
  if (text !== undefined) {
    return {
      glyph: 'T',
      kind: `Text · ${text.languageCode}`,
      format: 'Well-known · type T',
      value: text.text,
      api: 'NdefCodec.parseTextRecord(record)',
    }
  }
  const poster = NdefCodec.parseSmartPosterRecord(record)
  if (poster !== undefined) {
    const title = poster.titles[0]?.text
    return {
      glyph: 'S',
      kind: 'Smart Poster',
      format: 'Well-known · type Sp',
      value: title === undefined ? poster.uri : `${title} → ${poster.uri}`,
      api: 'NdefCodec.parseSmartPosterRecord(record)',
    }
  }
  const uri = NdefCodec.parseUriRecord(record)
  if (uri !== undefined) {
    const isAbsolute = record.tnf === NdefTypeNameFormat.AbsoluteUri
    return {
      glyph: 'U',
      kind: 'URI',
      format: isAbsolute ? 'Absolute URI' : 'Well-known · type U',
      value: uri,
      api: 'NdefCodec.parseUriRecord(record)',
    }
  }
  switch (record.tnf) {
    case NdefTypeNameFormat.Empty:
      return { glyph: '∅', kind: 'Empty', format: 'Empty record', value: '(no payload)', api: 'record.tnf' }
    case NdefTypeNameFormat.External:
      if (record.type === 'android.com:pkg') {
        return {
          glyph: 'A',
          kind: 'Android app',
          format: 'External · android.com:pkg',
          value: new TextDecoder().decode(record.payload),
          api: 'record.payload',
        }
      }
      return {
        glyph: 'E',
        kind: 'External',
        format: `External · ${record.type}`,
        value: previewHex(record.payload),
        api: 'record.payload',
      }
    case NdefTypeNameFormat.MimeMedia:
      return {
        glyph: 'M',
        kind: 'MIME',
        format: `MIME · ${record.type}`,
        value: record.type.startsWith('text/') ? new TextDecoder().decode(record.payload) : previewHex(record.payload),
        api: 'record.payload',
      }
    default: {
      const formatName = NdefTypeNameFormat[record.tnf] ?? String(record.tnf)
      return {
        glyph: '?',
        kind: formatName,
        format: record.type === '' ? formatName : `${formatName} · ${record.type}`,
        value: previewHex(record.payload),
        api: 'record.payload',
      }
    }
  }
}

/** A short label for the kinds of records in a message, such as `URI + Text`. */
export function recordKinds(records: NdefRecord[]): string {
  if (records.length === 0) return 'empty'
  const kinds = records.map((record) => viewNdefRecord(record).kind.split(' · ')[0] ?? '')
  return [...new Set(kinds)].join(' + ')
}
