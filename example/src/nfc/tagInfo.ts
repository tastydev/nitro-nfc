import { NdefTagType, NfcTechnology, type MifareUltralightVersion, type NfcTag } from 'nitro-nfc'

/** Bytes as uppercase hex pairs separated by spaces, such as `04 A2 3B`. */
export function spacedHex(bytes: ArrayBuffer | Uint8Array): string {
  const array = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  return Array.from(array, (byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' ')
}

/** Bytes as uppercase hex without separators. */
export function compactHex(bytes: ArrayBuffer): string {
  return new Uint8Array(bytes).toHex().toUpperCase()
}

/** The tag's UID as spaced hex. Tags from an iOS NDEF-only session have no id. */
export function describeUid(tag: NfcTag): string {
  return tag.id.byteLength === 0 ? '(no id)' : spacedHex(tag.id)
}

export function technologyNames(tag: NfcTag): string[] {
  return tag.technologies.map((technology) => NfcTechnology[technology] ?? String(technology))
}

/** The most specific family the tag's technologies reveal, before any radio I/O. */
export function tagFamily(tag: NfcTag): string {
  const has = (technology: NfcTechnology) => tag.technologies.includes(technology)
  if (has(NfcTechnology.MifareClassic)) return 'MIFARE Classic'
  if (has(NfcTechnology.MifareUltralight)) return 'MIFARE Ultralight'
  if (has(NfcTechnology.IsoDep)) return 'ISO-DEP card'
  if (has(NfcTechnology.NfcV)) return 'ISO 15693'
  if (has(NfcTechnology.NfcF)) return 'FeliCa'
  if (has(NfcTechnology.NfcBarcode)) return 'NFC Barcode'
  if (has(NfcTechnology.NfcB)) return 'NFC-B'
  if (has(NfcTechnology.NfcA)) return 'NFC-A'
  if (has(NfcTechnology.Ndef)) return 'NDEF tag'
  return 'Tag'
}

// GET_VERSION storage size bytes, as the NXP datasheets list them.
const ntagStorage = new Map([
  [0x0f, 'NTAG213'],
  [0x11, 'NTAG215'],
  [0x13, 'NTAG216'],
])
const ultralightStorage = new Map([
  [0x0b, 'Ultralight EV1 48 B'],
  [0x0e, 'Ultralight EV1 128 B'],
])

/** The chip name a GET_VERSION response identifies, such as `NTAG215`. */
export function chipName(version: MifareUltralightVersion): string {
  const storage = `storage 0x${version.storageSize.toString(16).padStart(2, '0').toUpperCase()}`
  switch (version.productType) {
    case 0x04:
      return ntagStorage.get(version.storageSize) ?? `NTAG, ${storage}`
    case 0x03:
      return ultralightStorage.get(version.storageSize) ?? `Ultralight, ${storage}`
    default:
      return `Product 0x${version.productType.toString(16).padStart(2, '0').toUpperCase()}`
  }
}

export function vendorName(vendorId: number): string {
  return vendorId === 0x04 ? 'NXP' : `vendor 0x${vendorId.toString(16).padStart(2, '0')}`
}

const ndefTypeLabels: Record<NdefTagType, string> = {
  [NdefTagType.NfcForumType1]: 'Type 1',
  [NdefTagType.NfcForumType2]: 'Type 2',
  [NdefTagType.NfcForumType3]: 'Type 3',
  [NdefTagType.NfcForumType4]: 'Type 4',
  [NdefTagType.NfcForumType5]: 'Type 5',
  [NdefTagType.MifareClassic]: 'Classic',
  [NdefTagType.Unknown]: 'Unknown',
}

export function ndefTypeLabel(type: NdefTagType): string {
  return ndefTypeLabels[type] ?? 'Unknown'
}

/** A wall-clock time such as `14:32:08`. */
export function clockTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
