# nitro-nfc

NFC tag and card reading for NitroUI, built as a Nitro module. The feature set follows `react-native-nfc-manager` v4, with an API designed for Nitro:

- **Typed handles.** Sessions, tags and technologies are HybridObjects. There is no global request state.
- **Bytes.** Data is passed as `ArrayBuffer`.
- **Listeners.** Events use additive `addOn…Listener` subscriptions.
- **Synchronous where it's cheap.** Support checks, tag ids and technologies, cached NDEF, and the NDEF and MIFARE codecs return immediately.
- **Radio I/O returns Promises.** It runs on one native NFC thread, and batch calls never return to JavaScript between commands.

| Platform | Status |
|---|---|
| Android | Implemented. Uses reader mode only (`NfcAdapter.enableReaderMode`). |
| iOS | Stubs that throw `not-implemented`; see [iOS phase](#ios-phase). |
| Shared C++ | `NdefCodec` and `MifareClassicCodec`, identical on both platforms. |

## Setup

The module is an app-local workspace package (`Modules/NitroNfc`) imported as `nitro-nfc`. Module manifests are not merged, so the app's own `android/app/src/main/AndroidManifest.xml` must declare:

```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature android:name="android.hardware.nfc" android:required="false" />
```

To launch the app from a tag, also add an `NDEF_DISCOVERED` intent filter to the main Activity. The app's `singleTask` launch mode routes later tags to the running app. Run `bun run nitro-ui prepare` after changing a spec.

## Quick start

```ts
import { defaultNfcReaderSessionOptions, NdefCodec, useNfcReaderSession, withTechnology } from 'nitro-nfc'

useNfcReaderSession(defaultNfcReaderSessionOptions, async (tag) => {
  const ndef = tag.getNdef()
  for (const record of ndef?.cachedMessage?.records ?? []) {
    console.log(NdefCodec.parseTextRecord(record)?.text ?? NdefCodec.parseUriRecord(record))
  }
}, { enabled: isFocused })
```

The one-shot flow, equivalent to v4's `requestTechnology` with `getTag`:

```ts
const response = await withNfcTag(defaultNfcReaderSessionOptions, (tag) => {
  const isoDep = tag.getIsoDep()
  if (isoDep === undefined) throw new Error('Not a smart card')
  return withTechnology(isoDep, (card) => card.sendApdu({ cla: 0x00, ins: 0xa4, p1: 0x04, p2: 0x00, data, le: 256 }))
}, { timeoutMs: 15000, technology: NfcTechnology.IsoDep })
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

The demo's **Run transceive benchmark** sends the same read-only frame N times, once one by one with `transceive` and once batched with `transceiveMany`, and shows both timings side by side.
- **Hex, Base64 and text.** Use the runtime's built-ins: `Uint8Array.prototype.toHex()`, `Uint8Array.fromHex()`, `toBase64()`, `TextEncoder` and `TextDecoder`.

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

## Where the code lives

| Kind | Location | Why |
|---|---|---|
| Pure byte codecs (NDEF, MIFARE value blocks and access bits) | `cpp/` (shared C++ HybridObjects) | Byte-identical on both platforms. No JNI or Swift bridge on synchronous calls. |
| Radio sessions, tags and protocol loops | `android/` (Kotlin), later `ios/` (Swift) | The OS NFC stacks have no C or C++ API. |
| Frames needed between commands (APDU chaining, FAST_READ, ISO 15693 and FeliCa framing) | Kotlin and Swift, on the NFC thread | Saves a JavaScript round trip per command. |

## Runtime lifetime on Android

A reload, or a finished Activity, closes the JavaScript runtime without running React cleanups. The Kotlin singletons would otherwise keep that runtime's listeners and its reader session, so the next runtime could not start a session. `ListenerSet`, `ReaderModeController` and `BackgroundNdefDispatcher` register with `RuntimeResources`, which closes them with the runtime: listeners are dropped, and session, launch and background tags release their connections and reject further I/O. `ignoreUntilRemoved` and the I/O timing events check its `generation`, so they never reach a runtime that did not ask for them.

`RuntimeResources` is `internal` in `nitro-ui-core`, not a public SDK API. It compiles because every module builds into the shared `:runtime` Gradle module, and NitroUI's own packages use it the same way. NitroUI 0.4.0 has no public equivalent. After an SDK upgrade, check that it still exists and still closes on reload, and switch to a public runtime-lifecycle hook if NitroUI adds one.

## iOS phase

The Swift files in `ios/` compile against the generated specs but only stub the API. Each file lists its CoreNFC mapping. To finish iOS on physical iPhones:

1. **Regenerate and check the stubs.** Run `bun run nitro-ui prepare` with Xcode available, then fix any stub signature drift.
2. **Edit `ios/`:**
   - Add `NFCReaderUsageDescription` to `Info.plist`.
   - Add the entitlement `com.apple.developer.nfc.readersession.formats = [NDEF, TAG]`.
   - Add `com.apple.developer.nfc.readersession.iso7816.select-identifiers` (the AIDs the app selects) and `com.apple.developer.nfc.readersession.felica.systemcodes` if needed.
   - For launch tags, add associated domains for the launch URI and forward `SceneDelegate.scene(_:continue:)` with `ndefMessagePayload`.
3. **Implement the reader session.** Wrap `NFCTagReaderSession` in `HybridNfcReaderSession`, using a dedicated serial `DispatchQueue` and CoreNFC's async APIs.
4. **Verify on a device:**
   - FeliCa packets go without the length byte.
   - Whether `NFCISO15693Tag.sendRequest` inserts the UID for addressed requests.
