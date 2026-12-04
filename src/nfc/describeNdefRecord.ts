import { NdefCodec, NdefTypeNameFormat, type NdefRecord } from 'nitro-nfc'

/** A one-line, human-readable summary of an NDEF record for the demo log. */
export function describeNdefRecord(record: NdefRecord): string {
  const text = NdefCodec.parseTextRecord(record)
  if (text !== undefined) return `Text (${text.languageCode}): ${text.text}`
  const poster = NdefCodec.parseSmartPosterRecord(record)
  if (poster !== undefined) {
    const title = poster.titles[0]?.text
    return title === undefined ? `Smart Poster: ${poster.uri}` : `Smart Poster: ${title} → ${poster.uri}`
  }
  const uri = NdefCodec.parseUriRecord(record)
  if (uri !== undefined) return `URI: ${uri}`
  if (record.tnf === NdefTypeNameFormat.External && record.type === 'android.com:pkg') {
    return `Android app: ${new TextDecoder().decode(record.payload)}`
  }
  const tnfName = NdefTypeNameFormat[record.tnf] ?? String(record.tnf)
  return `${tnfName} "${record.type}": ${new Uint8Array(record.payload).toHex()}`
}
