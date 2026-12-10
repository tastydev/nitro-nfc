/** What a 4-byte page of an NFC Forum Type 2 tag (MIFARE Ultralight, NTAG) holds. */
export type PageRegion = 'header' | 'capability' | 'ndef' | 'data'

export interface MemoryPage {
  index: number
  hex: string
  ascii: string
  region: PageRegion
}

const pageSize = 4
const firstDataByte = 16

/** Returns the byte range of the first NDEF TLV in the data area, or `undefined` when there is none. */
function findNdefTlv(bytes: Uint8Array): [number, number] | undefined {
  let offset = firstDataByte
  while (offset < bytes.length) {
    const tag = bytes[offset] ?? 0
    if (tag === 0x00) {
      offset += 1
      continue
    }
    if (tag === 0xfe) return undefined
    let length = bytes[offset + 1]
    let headerLength = 2
    if (length === undefined) return undefined
    if (length === 0xff) {
      length = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0)
      headerLength = 4
    }
    const end = offset + headerLength + length
    // The terminator TLV right after the message belongs to it.
    if (tag === 0x03) return [offset, bytes[end] === 0xfe ? end + 1 : end]
    offset = end
  }
  return undefined
}

/** Splits a dump that starts at page 0 into pages, each with its hex, ASCII and region. */
export function mapMemory(data: ArrayBuffer): MemoryPage[] {
  const bytes = new Uint8Array(data)
  const ndef = findNdefTlv(bytes)
  const pages: MemoryPage[] = []
  for (let start = 0; start < bytes.length; start += pageSize) {
    const page = bytes.subarray(start, start + pageSize)
    const index = start / pageSize
    let region: PageRegion = 'data'
    if (index < 3) region = 'header'
    else if (index === 3) region = 'capability'
    else if (ndef !== undefined && start < ndef[1] && start + pageSize > ndef[0]) region = 'ndef'
    pages.push({
      index,
      hex: Array.from(page, (byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' '),
      ascii: Array.from(page, (byte) => (byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : '.')).join(''),
      region,
    })
  }
  return pages
}
