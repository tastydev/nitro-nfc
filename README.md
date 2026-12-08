# nitro-nfc

[![npm](https://img.shields.io/npm/v/nitro-nfc)](https://www.npmjs.com/package/nitro-nfc)
[![CI](https://github.com/tastydev/nitro-nfc/actions/workflows/ci.yml/badge.svg)](https://github.com/tastydev/nitro-nfc/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/nitro-nfc)](https://github.com/tastydev/nitro-nfc/blob/master/LICENSE)

NFC tag and card reading for [NitroUI](https://nitro-ui.com), written from scratch as a Nitro module. It takes its inspiration from [`react-native-nfc-manager`](https://github.com/revtel/react-native-nfc-manager) and covers similar ground, from NDEF to IsoDep, NfcA/B/F/V and MIFARE. The API, the native code and the threading model are new, and built around what Nitro makes possible:

- **Objects, not global state.** Reader sessions, tags and technology handles are typed HybridObjects that you hold and pass around. Nothing depends on a hidden "current request".
- **Raw bytes.** Payloads, tag ids and frames are `ArrayBuffer`s.
- **Subscriptions.** Every event is an `addOn…Listener` subscription with its own `remove()`, so several listeners can coexist.
- **Synchronous where it's cheap.** Support checks, tag ids and technologies, cached NDEF, and the NDEF and MIFARE codecs return immediately.
- **One native NFC thread.** Radio I/O returns Promises and runs on a dedicated native thread. Batch calls such as `transceiveMany` and `readPageRange` run every command natively, without a JavaScript round trip in between.
- **Shared C++ codecs.** NDEF and MIFARE Classic encoding live in C++, so both platforms produce byte-identical results.

| Platform | Status |
|---|---|
| Android | Implemented. Uses reader mode only (`NfcAdapter.enableReaderMode`). |
| iOS | Stubs that throw `not-implemented`. CoreNFC support is planned. |
| Shared C++ | `NdefCodec` and `MifareClassicCodec`, identical on both platforms. |

## Requirements

| nitro-nfc | NitroUI | nitro-core |
|---|---|---|
| 0.x | 0.4.x | 1.0.0 alpha (the version your NitroUI SDK pins) |

The Android implementation uses SDK internals that can change between NitroUI minor versions, so each nitro-nfc release supports one NitroUI minor line. It's declared through the `nitro-ui-renderer` peer dependency.

## Installation

```sh
bun add nitro-nfc
```

Add it to your app's own `dependencies`. NitroUI links the native modules that the app declares directly, not transitive ones. Then run `bun install`. The app's `postinstall` (`nitro-ui prepare`) generates the bindings and links the module. Rebuild the app afterwards with `bun run android`.

### Android

Module manifests are not merged, so the app's own `android/app/src/main/AndroidManifest.xml` must declare:

```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature android:name="android.hardware.nfc" android:required="false" />
```

To launch the app from a tag, also add an `NDEF_DISCOVERED` intent filter to the main Activity. Give the Activity `android:launchMode="singleTask"`, which routes later tags to the running app:

```xml
<intent-filter>
  <action android:name="android.nfc.action.NDEF_DISCOVERED" />
  <category android:name="android.intent.category.DEFAULT" />
  <data android:scheme="https" android:host="your.domain" android:pathPrefix="/nfc" />
</intent-filter>
```

The [example app's manifest](https://github.com/tastydev/nitro-nfc/blob/master/example/android/app/src/main/AndroidManifest.xml) shows the full setup.

### iOS

The iOS implementation isn't there yet. The module builds, and the capability checks answer (`Nfc.isSupported` reports CoreNFC availability), but reader sessions and tag I/O throw `not-implemented`. Until iOS support lands, gate NFC features by platform in cross-platform apps.

## Quick start

The recommended API is the `useNfcReaderSession` hook. It runs a reader session while `enabled` is true, hands every discovered tag to your callback, and stops the session when the component unmounts or `enabled` turns false:

```ts
import { defaultNfcReaderSessionOptions, NdefCodec, useNfcReaderSession, withTechnology } from 'nitro-nfc'

useNfcReaderSession(defaultNfcReaderSessionOptions, async (tag) => {
  const ndef = tag.getNdef()
  for (const record of ndef?.cachedMessage?.records ?? []) {
    console.log(NdefCodec.parseTextRecord(record)?.text ?? NdefCodec.parseUriRecord(record))
  }
}, { enabled: isFocused })
```

The example app's [`NfcScreen.tsx`](https://github.com/tastydev/nitro-nfc/blob/master/example/src/nfc/NfcScreen.tsx) shows the full pattern:
- `useNfcAdapterState` enables scanning only while NFC is on.
- `useNfcReaderSession` handles tag discovery.
- `withTechnology` connects a handle for each read or write and closes it again.

For a one-shot exchange, `withNfcTag` is the equivalent of `react-native-nfc-manager`'s `requestTechnology` with `getTag`. It scans for one matching tag, runs your callback, and stops the session afterwards, even when the callback throws. In UI code, prefer the hook:

```ts
const response = await withNfcTag(defaultNfcReaderSessionOptions, (tag) => {
  const isoDep = tag.getIsoDep()
  if (isoDep === undefined) throw new Error('Not a smart card')
  return withTechnology(isoDep, (card) => card.sendApdu({ cla: 0x00, ins: 0xa4, p1: 0x04, p2: 0x00, data, le: 256 }))
}, { timeoutMs: 5000, technology: NfcTechnology.IsoDep })
```

## API

- **`Nfc`** (static)
  - Capability checks: `isSupported`, `isMifareClassicSupported`, `isEnabled()`.
  - System: `openSettings()`, `addOnAdapterStateChangedListener`, `getAntennaInfo()` (Android 14+).
  - Sessions: `createReaderSession(options)`.
  - Launch and background tags: `getLaunchMessage()`, `getLaunchTag()` (Android only), `clearLaunch()`, `addOnBackgroundNdefListener`.
- **`NfcReaderSession`**
  - `start()`, `stop(errorMessage?)`, `isActive`.
  - iOS controls: `restartPolling()`, `setAlertMessage()`.
  - Listeners: `addOnTagDiscoveredListener`, `addOnInvalidatedListener`.
  - Options map to reader mode:

    | Option | Android setting |
    |---|---|
    | `technologies` | `FLAG_READER_NFC_*` |
    | `skipNdefCheck` | `FLAG_READER_SKIP_NDEF_CHECK`. Faster discovery, but tags then report no `Ndef`/`NdefFormatable`, so `getNdef()` returns `undefined`. |
    | `playPlatformSounds` | `FLAG_READER_NO_PLATFORM_SOUNDS` |
    | `presenceCheckDelayMs` | `EXTRA_READER_PRESENCE_CHECK_DELAY` |

    The options are fixed for the session's lifetime.
  - Tags and handles from a session reject with `session-invalidated` after it stops.
- **`NfcTag`**
  - `id`, `technologies`, a cached handle getter per technology, and `ignoreUntilRemoved(debounceMs, onRemoved)` (Android). Android ignores one tag at a time, so a call on another tag replaces the earlier one, whose `onRemoved` never runs.
  - For a hex id: `new Uint8Array(tag.id).toHex()`.
- **Technology handles.** Every handle has `connect()` and `close()`. Connecting one closes the tag's other connected handle. Transceiver handles add `transceive`, `transceiveMany` and `maxTransceiveLength`. Handle-specific members:

  | Handle | Members |
  |---|---|
  | `Ndef` | `cachedMessage`, `readMessage`, `writeMessage`, `makeReadOnly` |
  | `NdefFormatable` | `format`, `formatReadOnly` |
  | `IsoDep` | `sendApdu` (follows `61xx`/`6Cxx` natively) |
  | `NfcF` | `transceive` takes packets without the length byte on both platforms |
  | `NfcV` | `sendRequest`, `readBlocks`, `writeBlock`, `getSystemInfo` |
  | `MifareClassic` | sector and block math, `authenticateSector`, block and value operations, `readSector` |
  | `MifareUltralight` | `readPageRange` (FAST_READ on NTAG), `getVersion`, `authenticatePassword`, `readSignature` |
  | `NfcBarcode` | barcode type and bytes |

  `IsoDep`, `NfcA`, `NfcF`, `MifareClassic` and `MifareUltralight` also have `setTimeout(ms)` and `timeout`. The timeout is kept across reconnects.
- **`NdefCodec`** (C++)
  - Record builders: empty, text, URI, MIME, external, absolute URI, Android Application Record, Smart Poster.
  - Parsers for text, URI and Smart Poster records.
  - `encodeMessage` and `decodeMessage`.
- **`MifareClassicCodec`** (C++)
  - Value blocks.
  - Sector trailers. It refuses access conditions that lock a sector forever unless `allowPermanentLock` is set.
- **Hooks and helpers:** `useNfcAdapterState`, `useNfcReaderSession`, `withNfcTag`, `withTechnology`, `getNfcErrorCode`, `defaultNfcReaderSessionOptions`.
- **Hex, Base64 and text.** Use the runtime's built-ins: `Uint8Array.prototype.toHex()`, `Uint8Array.fromHex()`, `toBase64()`, `TextEncoder` and `TextDecoder`.

## Measuring transceive times

`Nfc.addOnIoTimingListener` reports an `NfcIoTiming` for every radio operation of every technology handle, measured natively on the NFC thread. Timing runs only while a listener exists.

| Field | Meaning |
|---|---|
| `technology`, `operation` | Which handle method ran, such as `IsoDep` and `sendApdu`. |
| `queuedMs` | Time from the call until the NFC thread started it, including waiting behind earlier operations. |
| `durationMs` | Time on the NFC thread: radio time plus native processing. |
| `frameDurationsMs` | One entry per radio exchange: each frame of `transceive`/`transceiveMany`, each APDU of `sendApdu` (including GET RESPONSE), each command of `readPageRange`, `readBlocks` and `readSector`. |
| `succeeded` | Whether the operation succeeded. |

Measure the end-to-end time in JavaScript as well. The end-to-end time minus `queuedMs` and `durationMs` is the JavaScript ↔ native overhead.

```ts
const subscription = Nfc.addOnIoTimingListener((timing) => {
  console.log(`${timing.operation}: ${timing.durationMs.toFixed(2)} ms`, timing.frameDurationsMs)
})
const startedAt = performance.now()
await isoDep.transceive(command)
console.log(`round trip ${(performance.now() - startedAt).toFixed(2)} ms`)
subscription.remove()
```

Events are posted to the JavaScript thread after the operation finishes. They can arrive just after the awaited promise resolves.

The example app's **Run transceive benchmark** ([`runTransceiveBenchmark.ts`](https://github.com/tastydev/nitro-nfc/blob/master/example/src/nfc/runTransceiveBenchmark.ts)) sends the same read-only frame N times, once one by one with `transceive` and once batched with `transceiveMany`, and shows both timings side by side.

## Errors

Every error message starts with `[nitro-nfc:<code>]`. `getNfcErrorCode(error)` returns the code:

| Code | Meaning |
|---|---|
| `tag-lost` | The tag left the field during I/O. |
| `io-failure` | Radio I/O failed. |
| `not-connected` | The handle isn't connected. |
| `authentication-failed` | A key or password was rejected. |
| `not-writable` | The tag is read-only. |
| `message-too-large` | The message doesn't fit on the tag. |
| `invalid-argument` | An argument is out of range or malformed. |
| `session-active` | Another reader session is running. |
| `session-invalidated` | The session behind this tag or handle has stopped. |
| `not-enabled` | NFC is turned off. |
| `not-supported` | The device or platform can't do this. |
| `not-implemented` | The iOS stubs. |
| `timeout` | `withNfcTag` found no tag in time. |

## Example app

[`example/`](https://github.com/tastydev/nitro-nfc/tree/master/example) is a NitroUI app that exercises the whole API: tag discovery, NDEF, the codec self-test and the transceive benchmark. To run it from a clone:

```sh
bun install
bun example android
```

## Contributing

The repository layout, development setup and release process are in [CONTRIBUTING.md](https://github.com/tastydev/nitro-nfc/blob/master/CONTRIBUTING.md).

## License

[MIT](https://github.com/tastydev/nitro-nfc/blob/master/LICENSE)
