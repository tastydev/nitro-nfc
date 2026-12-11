import { MifareClassicCodec, NdefCodec, NdefSmartPosterAction, type NdefMessage } from 'nitro-nfc'

/** Which shared C++ codec a check exercises. */
export type SelfTestCodec = 'NDEF' | 'Classic'

interface SelfTestCase {
  name: string
  codec: SelfTestCodec
  run: () => boolean
}

/** The outcome of one self-test check. */
export interface SelfTestResult {
  name: string
  codec: SelfTestCodec
  passed: boolean
}

const hex = (buffer: ArrayBuffer) => new Uint8Array(buffer).toHex()
const bytes = (value: string) => Uint8Array.fromHex(value).buffer
const throws = (run: () => unknown) => {
  try {
    run()
    return false
  } catch {
    return true
  }
}

const cases: SelfTestCase[] = [
  {
    name: 'Text record encodes per NFC Forum',
    codec: 'NDEF',
    run: () =>
      hex(NdefCodec.encodeMessage({ records: [NdefCodec.createTextRecord('hello', 'en')] })) ===
      'd101085402656e68656c6c6f',
  },
  {
    name: 'URI record abbreviates https://www.',
    codec: 'NDEF',
    run: () =>
      hex(NdefCodec.encodeMessage({ records: [NdefCodec.createUriRecord('https://www.example.com')] })) ===
      'd1010c55026578616d706c652e636f6d',
  },
  {
    name: 'Android Application Record encodes as android.com:pkg',
    codec: 'NDEF',
    run: () =>
      hex(
        NdefCodec.encodeMessage({ records: [NdefCodec.createAndroidApplicationRecord('com.example.nitronfcexample')] }),
      ) === 'd40f1b616e64726f69642e636f6d3a706b67636f6d2e6578616d706c652e6e6974726f6e66636578616d706c65',
  },
  {
    name: 'Message round-trips through decode',
    codec: 'NDEF',
    run: () => {
      const encoded = NdefCodec.encodeMessage({
        records: [NdefCodec.createTextRecord('Grüße', 'de'), NdefCodec.createUriRecord('tel:+4912345')],
      })
      const decoded = NdefCodec.decodeMessage(encoded)
      const text = decoded.records[0] === undefined ? undefined : NdefCodec.parseTextRecord(decoded.records[0])
      const uri = decoded.records[1] === undefined ? undefined : NdefCodec.parseUriRecord(decoded.records[1])
      return text?.text === 'Grüße' && text.languageCode === 'de' && uri === 'tel:+4912345'
    },
  },
  {
    name: 'UTF-16 text record decodes',
    codec: 'NDEF',
    run: () => {
      // Status 0x82: UTF-16, language "en"; then a big-endian BOM and "hi".
      const record = { ...NdefCodec.createTextRecord('', 'en'), payload: bytes('82656efeff00680069') }
      return NdefCodec.parseTextRecord(record)?.text === 'hi'
    },
  },
  {
    name: 'Smart Poster round-trips',
    codec: 'NDEF',
    run: () => {
      const record = NdefCodec.createSmartPosterRecord({
        uri: 'https://nitronfc.example/nfc',
        titles: [{ text: 'Nitro NFC Example', languageCode: 'en' }],
        action: NdefSmartPosterAction.Execute,
        size: 1024,
        mimeType: 'text/html',
      })
      const poster = NdefCodec.parseSmartPosterRecord(record)
      return (
        poster?.uri === 'https://nitronfc.example/nfc' &&
        poster.titles[0]?.text === 'Nitro NFC Example' &&
        poster.size === 1024 &&
        poster.mimeType === 'text/html'
      )
    },
  },
  {
    name: 'Long records use the 4-byte length',
    codec: 'NDEF',
    run: () => {
      const payload = new Uint8Array(300).fill(0x41).buffer
      const encoded = NdefCodec.encodeMessage({ records: [NdefCodec.createMimeRecord('text/plain', payload)] })
      return (
        new Uint8Array(encoded)[0] === 0xc2 && NdefCodec.decodeMessage(encoded).records[0]?.payload.byteLength === 300
      )
    },
  },
  {
    name: 'Bytes after the ME record are rejected',
    codec: 'NDEF',
    // The text record "hello" (en), then one more byte.
    run: () => throws(() => NdefCodec.decodeMessage(bytes('d101085402656e68656c6c6f00'))),
  },
  {
    name: 'Empty record with a payload is rejected',
    codec: 'NDEF',
    // Header 0xd0: MB, ME, SR and TNF Empty, then a 1-byte payload.
    run: () => throws(() => NdefCodec.decodeMessage(bytes('d0000141'))),
  },
  {
    name: 'Value block encodes 100 at address 4',
    codec: 'Classic',
    run: () => hex(MifareClassicCodec.encodeValueBlock(100, 4)) === '640000009bffffff6400000004fb04fb',
  },
  {
    name: 'Value block decodes negative values',
    codec: 'Classic',
    run: () => MifareClassicCodec.decodeValueBlock(MifareClassicCodec.encodeValueBlock(-42, 9))?.value === -42,
  },
  {
    name: 'Transport sector trailer encodes FF0780',
    codec: 'Classic',
    run: () => {
      const trailer = MifareClassicCodec.encodeSectorTrailer(
        {
          keyA: bytes('ffffffffffff'),
          access: { block0: 0, block1: 0, block2: 0, trailer: 1 },
          generalPurposeByte: 0x69,
          keyB: bytes('ffffffffffff'),
        },
        false,
      )
      return hex(trailer) === 'ffffffffffffff078069ffffffffffff'
    },
  },
  {
    name: 'Irreversible trailer is refused',
    codec: 'Classic',
    run: () => {
      try {
        MifareClassicCodec.encodeSectorTrailer(
          {
            keyA: bytes('ffffffffffff'),
            access: { block0: 0, block1: 0, block2: 0, trailer: 7 },
            generalPurposeByte: 0,
            keyB: bytes('ffffffffffff'),
          },
          false,
        )
        return false
      } catch {
        return true
      }
    },
  },
  {
    name: 'Corrupt access bits are rejected',
    codec: 'Classic',
    run: () => MifareClassicCodec.decodeSectorTrailer(bytes('ffffffffffffff07ff69ffffffffffff')) === undefined,
  },
]

/**
 * Runs the codec vectors and, when given a message the platform read from a tag, checks that the shared C++
 * decoder reads its encoding back the same way.
 */
export function runCodecSelfTest(platformMessage: NdefMessage | undefined): SelfTestResult[] {
  const results: SelfTestResult[] = cases.map((testCase) => {
    let passed = false
    try {
      passed = testCase.run()
    } catch {
      passed = false
    }
    return { name: testCase.name, codec: testCase.codec, passed }
  })
  if (platformMessage !== undefined) {
    let matches = false
    try {
      const decoded = NdefCodec.decodeMessage(NdefCodec.encodeMessage(platformMessage))
      matches =
        decoded.records.length === platformMessage.records.length &&
        decoded.records.every((record, index) => {
          const original = platformMessage.records[index]
          return (
            original !== undefined &&
            record.tnf === original.tnf &&
            record.type === original.type &&
            hex(record.payload) === hex(original.payload)
          )
        })
    } catch {
      matches = false
    }
    results.push({ name: "C++ codec matches the tag's platform-read message", codec: 'NDEF', passed: matches })
  }
  return results
}
