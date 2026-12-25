<!-- The banner and links are absolute URLs because scripts/prepack.ts ships this README to npm. -->
<p align="center">
  <img src="https://github.com/tastydev/nitro-nfc/raw/master/.github/assets/banner.jpeg" alt="nitro-nfc: fully typed NFC for NitroUI">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/nitro-nfc"><img src="https://img.shields.io/npm/v/nitro-nfc" alt="npm"></a>
  <a href="https://github.com/tastydev/nitro-nfc/actions/workflows/ci.yml"><img src="https://github.com/tastydev/nitro-nfc/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/tastydev/nitro-nfc/blob/master/LICENSE"><img src="https://img.shields.io/npm/l/nitro-nfc" alt="license"></a>
</p>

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
| iOS | Implemented with CoreNFC (`NFCTagReaderSession`, or `NFCNDEFReaderSession` for NDEF-only sessions). |
| Shared C++ | `NdefCodec` and `MifareClassicCodec`, identical on both platforms. |

## Requirements

| nitro-nfc | NitroUI | nitro-core |
|---|---|---|
| 0.8.x | 0.8.x | 1.0.0 alpha (the version your NitroUI SDK pins) |
| 0.7.x | 0.7.x | 1.0.0 alpha (the version your NitroUI SDK pins) |
| 0.6.x | 0.6.x | 1.0.0 alpha (the version your NitroUI SDK pins) |
| 0.1.0-beta.0 | 0.4.x | 1.0.0 alpha (the version your NitroUI SDK pins) |

The Android implementation uses SDK internals that can change between NitroUI minor versions, so each nitro-nfc minor version supports one NitroUI minor version: the one with the same number. It's declared through the `nitro-ui-renderer` peer dependency.

## Installation

```sh
bun add nitro-nfc
```

Add it to your app's own `dependencies`. NitroUI links the native modules that the app declares, and those that another native module lists in its own `dependencies`. It doesn't find one that only a JavaScript package depends on. Then run `bun install`. The app's `postinstall` (`nitro-ui prepare`) generates the bindings and links the module. Rebuild the app afterwards: `bun run android`, or a build from Xcode for iOS.

### Android

Module manifests are not merged, so the app's own `android/app/src/main/AndroidManifest.xml` must declare:

```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature android:name="android.hardware.nfc" android:required="false" />
```

To launch the app from a tag, give the main Activity `android:launchMode="singleTask"`, which routes later tags to the running app. Then add an `NDEF_DISCOVERED` intent filter on an alias of that Activity, guarded by the `DISPATCH_NFC_MESSAGE` permission:

```xml
<activity-alias
  android:name=".NfcEntry"
  android:targetActivity=".MainActivity"
  android:exported="true"
  android:permission="android.permission.DISPATCH_NFC_MESSAGE">
  <intent-filter>
    <action android:name="android.nfc.action.NDEF_DISCOVERED" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:scheme="https" android:host="your.domain" android:pathPrefix="/nfc" />
  </intent-filter>
</activity-alias>
```

Only the NFC service holds that permission, so other apps can't start the alias with a made-up tag. Android 17 requires it for apps that target API 37: it no longer delivers NFC intents to unguarded activities. It can't go on the main Activity itself, because the launcher doesn't hold it either.

The [example app's manifest](https://github.com/tastydev/nitro-nfc/blob/master/example/android/app/src/main/AndroidManifest.xml) shows the full setup.

### iOS

NFC needs a physical iPhone. The Simulator builds the app, but `Nfc.isSupported` is `false` there. Make these changes in the app's own Xcode project (`ios/`):

1. **Usage description.** Add `NFCReaderUsageDescription` to `Info.plist`. Without it, `start()` rejects with `not-supported`.
2. **Entitlement.** Add the *Near Field Communication Tag Reading* capability, or an entitlements file with the `TAG` format:

   ```xml
   <key>com.apple.developer.nfc.readersession.formats</key>
   <array>
     <string>TAG</string>
   </array>
   ```

   List only `TAG`. App Store Connect rejects the older `NDEF` value.
3. **ISO 7816 application identifiers**, for `IsoDep`. iOS reports an ISO-DEP card only when it can select one of the AIDs listed under `com.apple.developer.nfc.readersession.iso7816.select-identifiers`. It also rejects a SELECT by name of any AID not on that list. Add `D2760000850101` to read NFC Forum Type 4 NDEF tags. A MIFARE DESFire or Plus card that matches no AID still gets an `IsoDep` handle, through its MIFARE interface. iOS refuses payment applications, such as the PPSE `2PAY.SYS.DDF01`, even when listed: they need Apple's separate `NFCPaymentTagReaderSession`, which `nitro-nfc` doesn't use. SELECT by file identifier (`P1` other than `04`) isn't checked.
4. **FeliCa system codes**, for `NfcF`. List them under `com.apple.developer.nfc.readersession.felica.systemcodes`, such as `12FC` for NFC Forum Type 3 NDEF. Without them, sessions leave `NfcF` out of polling.

```xml
<key>NFCReaderUsageDescription</key>
<string>Read and write NFC tags.</string>
<key>com.apple.developer.nfc.readersession.iso7816.select-identifiers</key>
<array>
  <string>D2760000850101</string>
  <string>D2760001448000</string>
  <string>D27600014601</string>
  <string>D27600014606</string>
  <string>D27600000102</string>
  <string>A000000167455349474E</string>
  <string>D27600006601</string>
  <string>D27600014602</string>
  <string>E828BD080FA000000167455349474E</string>
  <string>E828BD080FD27600006601</string>
  <string>D27600014603</string>
</array>
<key>com.apple.developer.nfc.readersession.felica.systemcodes</key>
<array>
  <string>12FC</string>
  <string>0003</string>
</array>
```

Besides the NDEF entries, the example app lists the applications of German health cards (eGK, HBA) and the FeliCa system code `0003` of Japanese transit cards such as Suica. List only the identifiers your app uses.

An app that only reads and writes NDEF can skip steps 3 and 4 and set `ndefOnly: true` in its session options.

To launch or reach the app from a tag outside a reader session (iOS background tag reading), the tag's first record must be a URI with one of the app's universal links:
- Set up Associated Domains for that domain.
- Forward the user activities from the app's `SceneDelegate`:

```swift
import NitroNfc
import NitroUIRuntime
import UIKit

final class SceneDelegate: NitroUISceneDelegate {
  override func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    NfcUserActivity.handleLaunch(connectionOptions.userActivities)
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  override func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    NfcUserActivity.handle(userActivity)
    super.scene(scene, continue: userActivity)
  }
}
```

`Nfc.getLaunchMessage()` and `Nfc.addOnBackgroundNdefListener` then receive the tag's NDEF message. iOS doesn't deliver the tag itself.

**Upgrading from nitro-nfc 0.6.x:** add `override` and the `super` call to `scene(_:continue:)` in your `SceneDelegate`, as above. NitroUI 0.7 implements this method itself, so without `override` the app no longer compiles.

The [example app's iOS project](https://github.com/tastydev/nitro-nfc/tree/master/example/ios/NitroUI) shows the full setup.

### Tags and NitroUI's deep links

Since 0.7, NitroUI treats the URI of a tag that launches or reaches the app outside a reader session as a deep link. On both platforms it also arrives in `scene.initialURLs` or `scene.addOnOpenURLListener` of [`useWindowScene()`](https://nitro-ui.com/docs/linking), next to `Nfc.getLaunchMessage()` or `Nfc.addOnBackgroundNdefListener`. If your app uses both, act on such a tag in only one of them. A scene URL doesn't show whether it came from a tag, and is as untrusted as any other link.

## Quick start

The recommended API is the `useNfcReaderSession` hook. It runs a reader session while `enabled` is true, hands every discovered tag to your callback, and stops the session when the component unmounts or `enabled` turns false:

```ts
import { defaultNfcReaderSessionOptions, NdefCodec, useNfcReaderSession, withTechnology } from 'nitro-nfc'

useNfcReaderSession(defaultNfcReaderSessionOptions, async (tag) => {
  const ndef = tag.getNdef()
  for (const record of ndef?.cachedMessage?.records ?? []) {
    console.log(NdefCodec.parseTextRecord(record)?.text ?? NdefCodec.parseUriRecord(record))
  }
}, { enabled: isScanning })
```

On iOS, a running session shows the system scanning sheet, which covers the app until the session stops:
- Enable the hook from a user action, such as a scan button, rather than screen focus. When the user cancels the sheet or it times out, the hook reports `error` and an `invalidationReason` that tells them apart. Turn `enabled` off then, or a later change of the options opens a new sheet.
- iOS stops polling after each detection. Call the hook's `restartPolling()` to read the next tag in the same sheet, and `setAlertMessage()` to change the sheet's text.

The example app's [`NfcDemoProvider.tsx`](https://github.com/tastydev/nitro-nfc/blob/master/example/src/demo/NfcDemoProvider.tsx) shows the full pattern:
- `useNfcAdapterState` enables scanning only while NFC is on.
- `useNfcReaderSession` handles tag discovery.
- On iOS each action scans its own tag with `withNfcTag`. On Android it runs on the last tag while the reader stays armed.
- `withTechnology` connects a handle for each read or write and closes it again ([`tagTools.ts`](https://github.com/tastydev/nitro-nfc/blob/master/example/src/nfc/tagTools.ts)).

For a one-shot exchange, `withNfcTag` is the equivalent of `react-native-nfc-manager`'s `requestTechnology` with `getTag`. It scans for one matching tag, runs your callback, and stops the session afterwards, even when the callback throws. In UI code, prefer the hook:

```ts
const response = await withNfcTag(defaultNfcReaderSessionOptions, (tag) => {
  const isoDep = tag.getIsoDep()
  if (isoDep === undefined) throw new Error('Not a smart card')
  return withTechnology(isoDep, (card) => card.sendApdu({ cla: 0x00, ins: 0xa4, p1: 0x04, p2: 0x00, data, le: 256 }))
}, { timeoutMs: 5000, technology: NfcTechnology.IsoDep })
```

The one-shot technology filter runs during native discovery. A session can also set `requiredTechnology` directly. On iOS, polling resumes only when the entire detection has no matching tag. If the callback throws, the caller receives the original error. The iOS sheet shows “NFC operation failed.” unless you supply display-safe text in `failureMessage`.

## API

**Breaking change** — `transceiveMany` rejects batches exceeding 256 frames or 1 MiB of command data with `invalid-argument`. Split larger requests into batches that meet both limits. Stopping a session prevents subsequent exchanges at the next frame boundary. An exchange already in progress may finish.

- **`Nfc`** (static)
  - Capability checks: `isSupported`, `isMifareClassicSupported`, `isEnabled()`.
  - System: `openSettings()`, `addOnAdapterStateChangedListener`, `getAntennaInfo()` (Android 14+).
  - Sessions: `createReaderSession(options)`.
  - Launch and background tags: `getLaunchMessage()`, `getLaunchTag()` (Android only), `clearLaunch()`, `addOnBackgroundNdefListener`. When Android reopens the app from Recents and replays its old launch intent, that tag is not reported again. Android 8 and 9 can still report it if the system had stopped the app in the background. Treat their messages like a deep link: they report what a tag held, not that a genuine tag was there. Anyone can write a tag with your URI, and an Android activity without the `DISPATCH_NFC_MESSAGE` guard can receive a forged NFC intent from another app. Don't authorize an action from them alone.
- **`NfcReaderSession`**
  - `start()`, `stop(errorMessage?)`, `isActive`.
  - iOS controls: `restartPolling()`, `setAlertMessage()`.
  - Listeners: `addOnTagDiscoveredListener`, `addOnInvalidatedListener`.
  - Options map to Android reader mode and to the iOS reader session:

    | Option | Android | iOS |
    |---|---|---|
    | `technologies` | `FLAG_READER_NFC_*` | Polling: `NfcA`/`NfcB` → ISO 14443, `NfcV` → ISO 15693, `NfcF` → ISO 18092 (only with FeliCa system codes in `Info.plist`). `NfcBarcode` is ignored. |
    | `skipNdefCheck` | `FLAG_READER_SKIP_NDEF_CHECK`. Faster discovery, but tags then report no `Ndef`/`NdefFormatable`, so `getNdef()` returns `undefined`. | Skips the NDEF status query and read that run before each tag is delivered, with the same effect. |
    | `playPlatformSounds` | `FLAG_READER_NO_PLATFORM_SOUNDS` | Ignored. The sheet controls sound. |
    | `presenceCheckDelayMs` | `EXTRA_READER_PRESENCE_CHECK_DELAY` | Ignored. |
    | `alertMessage` | Ignored. | The text of the scanning sheet. |
    | `ndefOnly` | Ignored. | Uses an `NFCNDEFReaderSession`. It reads and writes NDEF on every NFC Forum tag type without the AID and system-code lists, but its tags offer only `Ndef`, and their `id` is empty. |

    The options are fixed for the session's lifetime.
  - On iOS a session also ends when the user cancels the sheet or after 60 seconds. `addOnInvalidatedListener` reports both.
  - Tags and handles from a session reject with `session-invalidated` after it stops.
- **`NfcTag`**
  - `id`, `technologies`, a cached handle getter per technology, and `ignoreUntilRemoved(debounceMs, onRemoved)` (Android; `false` on iOS). Android ignores one tag at a time, so a call on another tag replaces the earlier one, whose `onRemoved` never runs.
  - For a hex id: `new Uint8Array(tag.id).toHex()`. ISO 15693 UIDs are least significant byte first on both platforms, as they go over the air.
- **Technology handles.** Every handle has `connect()` and `close()`. Connecting one closes the tag's other connected handle. Transceiver handles add `transceive`, `transceiveMany` and `maxTransceiveLength`. Handle-specific members:

  | Handle | Members |
  |---|---|
  | `Ndef` | `cachedMessage`, `readMessage`, `writeMessage`, `makeReadOnly` |
  | `NdefFormatable` | `format`, `formatReadOnly` |
  | `IsoDep` | `sendApdu` (follows `61xx`/`6Cxx` natively), `applicationData` (ATQB of type B cards) |
  | `NfcF` | `transceive` takes packets without the length byte on both platforms |
  | `NfcV` | `sendRequest`, `readBlocks`, `writeBlock`, `getSystemInfo` |
  | `MifareClassic` | sector and block math, `authenticateSector`, block and value operations, `readSector` |
  | `MifareUltralight` | `readPageRange` (FAST_READ on NTAG), `getVersion`, `authenticatePassword`, `readSignature` |
  | `NfcBarcode` | barcode type and bytes |

  `IsoDep`, `NfcA`, `NfcF`, `MifareClassic` and `MifareUltralight` also have `setTimeout(ms)` and `timeout`. The timeout is kept across reconnects.
- **Handles on iOS.** CoreNFC connects to one tag at a time and reports each tag as one of four types:

  | CoreNFC tag | Handles |
  |---|---|
  | ISO 7816 (one of the app's AIDs matched) | `IsoDep` |
  | MIFARE (Ultralight, NTAG, DESFire, Plus, other ISO 14443-A) | `NfcA`; `MifareUltralight` for Ultralight and NTAG; `IsoDep` for DESFire and Plus |
  | ISO 15693 | `NfcV` |
  | FeliCa | `NfcF` |
  | Any tag of an `ndefOnly` session | `Ndef` only |

  Every type also offers `Ndef` when the tag holds NDEF data. `NdefFormatable`, `NfcB`, `MifareClassic` and `NfcBarcode` are Android only. Differences on iOS:
  - `setTimeout` has no effect, because CoreNFC has no transceive timeout. `timeout` reads back the value that was set, or 0.
  - Always `undefined`: `NfcA.atqa` and `sak`, `NfcF.manufacturer`, `NfcV.dsfId` and `responseFlags`, `IsoDep.hiLayerResponse`. `NfcV.getSystemInfo()` returns the DSFID.
  - `MifareUltralight.type` is `Unknown`, because CoreNFC can't tell Ultralight C apart. `getVersion()` identifies NTAG and Ultralight EV1.
  - iOS can't wake a tag after it rejected a command, such as GET_VERSION on an original Ultralight or a wrong `authenticatePassword`. The tag answers nothing more until it's discovered again, for example after `restartPolling()`. For the same reason, `readPageRange` doesn't probe with GET_VERSION on iOS: it uses FAST_READ only after `getVersion()` identified NTAG or Ultralight EV1 on that handle, and READ otherwise.
  - `IsoDep.isExtendedLengthApduSupported` is `true` for ISO 7816 tags, and `false` for DESFire and Plus cards reached through their MIFARE interface.
- **`NdefCodec`** (C++)
  - Record builders: empty, text, URI, MIME, external, absolute URI, Android Application Record, Smart Poster.
  - Parsers for text, URI and Smart Poster records.
  - `encodeMessage` and `decodeMessage`.
- **`MifareClassicCodec`** (C++)
  - Value blocks.
  - Sector trailers. It refuses access conditions that lock a sector forever unless `allowPermanentLock` is set.
- **Hooks and helpers:** `useNfcAdapterState`, `useNfcReaderSession` (which also returns `invalidationReason`, `restartPolling` and `setAlertMessage`), `withNfcTag`, `withTechnology`, `getNfcErrorCode`, `defaultNfcReaderSessionOptions`.
- **Hex, Base64 and text.** Use the runtime's built-ins: `Uint8Array.prototype.toHex()`, `Uint8Array.fromHex()`, `toBase64()`, `TextEncoder` and `TextDecoder`.

## Measuring transceive times

`Nfc.addOnIoTimingListener` reports an `NfcIoTiming` for every radio operation of every technology handle, measured natively on the NFC thread. Timing runs only while a listener exists.

| Field | Meaning |
|---|---|
| `technology`, `operation` | Which handle method ran, such as `IsoDep` and `sendApdu`. |
| `queuedMs` | Time from the call until the NFC thread started it, including waiting behind earlier operations. |
| `durationMs` | Time on the NFC thread: radio time plus native processing. |
| `timingId` | Optional string passed as the second argument to `transceive` or `transceiveMany`. Use a unique, non-sensitive value since all timing listeners receive it. |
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

Events are posted to the JavaScript thread after the operation finishes. They can arrive just after the awaited promise resolves. On iOS each frame is one CoreNFC command, timed from the call until CoreNFC completes it.

The example app's **Batching benchmark** in its Lab tab ([`runTransceiveBenchmark.ts`](https://github.com/tastydev/nitro-nfc/blob/master/example/src/nfc/runTransceiveBenchmark.ts)) sends the same read-only frame N times, once one by one with `transceive` and once batched with `transceiveMany`, and shows both timings side by side.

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
| `not-supported` | The device or platform can't do this, or the iOS app lacks the NFC entitlement or an `Info.plist` entry. |
| `timeout` | `withNfcTag` found no tag in time. |

## Example app

[`example/`](https://github.com/tastydev/nitro-nfc/tree/master/example) is a NitroUI app that exercises the whole API. Its Scan, Write, Lab and Activity tabs cover tag discovery, a tag inspector with the tools its technologies allow, NDEF encoding and writing, the codec self-test, the transceive benchmark and I/O timings. Its API lens labels each control with the `nitro-nfc` call behind it. To run it from a clone:

```sh
bun install
bun example start
```

Then build and open the app from a second terminal. `--list-devices` asks which connected device to use:

```sh
bun example android --list-devices
```

For iOS, copy `example/ios/Signing.local.xcconfig.example` to `Signing.local.xcconfig` and set your signing team and a bundle identifier there. NFC Tag Reading needs a paid Apple Developer team. Connect an iPhone and run `bun example ios --list-devices`, or open `example/ios/NitroUI.xcodeproj` in Xcode and run it from there. The list also offers booted Simulators, which have no NFC.

## Contributing

The repository layout, development setup and release process are in [CONTRIBUTING.md](https://github.com/tastydev/nitro-nfc/blob/master/CONTRIBUTING.md).

## Author

nitro-nfc is written and maintained by Alessandro Lion ([@tastydev](https://github.com/tastydev)).

## License

[MIT](https://github.com/tastydev/nitro-nfc/blob/master/LICENSE)
