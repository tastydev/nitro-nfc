import {
  MifareClassicCodec,
  MifareClassicKeyType,
  withTechnology,
  type MifareClassicAccessConditions,
  type MifareUltralightVersion,
  type NfcTag,
  type NfcVSystemInfo,
} from 'nitro-nfc'

const PPSE_NAME = '2PAY.SYS.DDF01'

/** The pages the tag inspector dumps. */
export const DUMP_PAGE_COUNT = 16

function requireHandle<Handle>(handle: Handle | undefined, message: string): Handle {
  if (handle === undefined) throw new Error(message)
  return handle
}

/** Reads GET_VERSION. On iOS a tag that rejects it answers nothing more until it is discovered again. */
export function readVersion(tag: NfcTag): Promise<MifareUltralightVersion> {
  const ultralight = requireHandle(tag.getMifareUltralight(), 'Not a MIFARE Ultralight or NTAG tag.')
  return withTechnology(ultralight, (handle) => handle.getVersion())
}

export interface PageDump {
  data: ArrayBuffer
  durationMs: number
}

/** Reads pages 0–15 in one native call. */
export function readPages(tag: NfcTag): Promise<PageDump> {
  const ultralight = requireHandle(tag.getMifareUltralight(), 'Not a MIFARE Ultralight or NTAG tag.')
  return withTechnology(ultralight, async (handle) => {
    const startedAt = performance.now()
    const data = await handle.readPageRange(0, DUMP_PAGE_COUNT)
    return { data, durationMs: performance.now() - startedAt }
  })
}

export interface SelectResult {
  /** The application that was selected. */
  application: string
  statusWord: number
  data: ArrayBuffer
  timeoutMs: number
}

/**
 * Selects the payment directory (PPSE) on Android. iOS reserves payment applications, so there it selects the
 * application iOS selected on discovery, which the Info.plist lists.
 */
export function selectApplication(tag: NfcTag, timeoutMs: number | undefined): Promise<SelectResult> {
  const isoDep = requireHandle(tag.getIsoDep(), 'Not an ISO-DEP card.')
  return withTechnology(isoDep, async (handle) => {
    if (timeoutMs !== undefined) await handle.setTimeout(timeoutMs)
    const aid = handle.initialSelectedAid
    const name = aid === undefined ? new TextEncoder().encode(PPSE_NAME).buffer : Uint8Array.fromHex(aid).buffer
    const response = await handle.sendApdu({ cla: 0x00, ins: 0xa4, p1: 0x04, p2: 0x00, data: name, le: 256 })
    return {
      application: aid ?? PPSE_NAME,
      statusWord: response.statusWord,
      data: response.data,
      timeoutMs: handle.timeout,
    }
  })
}

export interface NfcVInfo {
  manufacturerCode: number
  info: NfcVSystemInfo
}

export function readNfcVInfo(tag: NfcTag): Promise<NfcVInfo> {
  const nfcV = requireHandle(tag.getNfcV(), 'Not an ISO 15693 tag.')
  return withTechnology(nfcV, async (handle) => ({
    manufacturerCode: handle.icManufacturerCode,
    info: await handle.getSystemInfo(),
  }))
}

export interface ClassicSector {
  data: ArrayBuffer
  /** `undefined` when the access bits are inconsistent. */
  access: MifareClassicAccessConditions | undefined
}

/** Reads sector 0 with the transport key A (FF…FF) and decodes its trailer. */
export function readClassicSector0(tag: NfcTag): Promise<ClassicSector> {
  const classic = requireHandle(tag.getMifareClassic(), 'Not a MIFARE Classic card, or this phone cannot read it.')
  return withTechnology(classic, async (handle) => {
    const defaultKey = Uint8Array.fromHex('ffffffffffff').buffer
    const sector = new Uint8Array(await handle.readSector(0, defaultKey, MifareClassicKeyType.A))
    const trailer = MifareClassicCodec.decodeSectorTrailer(sector.slice(sector.length - 16).buffer)
    return { data: sector.buffer, access: trailer?.access }
  })
}
