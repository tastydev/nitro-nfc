import type { MifareClassicCodec } from '../specs/MifareClassicCodec.nitro'
import type { MifareClassicAccessConditions } from './MifareClassicAccessConditions'

/**
 * The content of a MIFARE Classic sector trailer: the two keys, the access conditions and the
 * general purpose byte.
 *
 * @see {@linkcode MifareClassicCodec.encodeSectorTrailer}
 * @see {@linkcode MifareClassicCodec.decodeSectorTrailer}
 */
export interface MifareClassicSectorTrailer {
  /** Key A, 6 bytes. Tags never return it when read, so it decodes as zeros. */
  keyA: ArrayBuffer
  /** The sector's access conditions. */
  access: MifareClassicAccessConditions
  /** The general purpose byte (byte 9), free for application use. */
  generalPurposeByte: number
  /** Key B, 6 bytes. Readable only when the access conditions allow it. */
  keyB: ArrayBuffer
}
