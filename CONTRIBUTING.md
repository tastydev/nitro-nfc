# Contributing

## Repository layout

```
/                         private workspace root: tooling, docs, release config
├─ packages/nitro-nfc/    the published npm package (a NitroUI module)
│  ├─ src/                TypeScript API; src/specs/*.nitro.ts are the Nitro specs
│  ├─ cpp/                shared C++ HybridObjects (NDEF and MIFARE codecs)
│  ├─ android/src/        Kotlin implementation
│  ├─ ios/                Swift implementation (CoreNFC)
│  ├─ Package.swift       SwiftPM manifest that NitroUI evaluates from the app's .nitro/native
│  └─ nitro.json          Nitrogen config ("environment": "bare")
├─ example/               NitroUI demo app that depends on nitro-nfc via workspace:*
│  ├─ src/                app code
│  └─ ios/ android/       permanent native host projects
├─ fuzz/                  libFuzzer harness for the shared C++ codecs
└─ scripts/               prepack and package checks
```

Bun workspaces hoist every dependency into the root `node_modules` (`bunfig.toml` sets `linker = "hoisted"`). That keeps the Android NDK paths below the Windows path limit. The SDK versions are pinned once, in the `catalog` of the root `package.json`, and the workspaces refer to them with `catalog:`.

## Setup

Prerequisites:

- Bun 1.4.5.
- Android Studio with the SDK and NDK.
- Xcode for iOS (macOS only).

```sh
bun install
```

The root `postinstall` runs `nitro-ui prepare --root example`. It generates the Nitro bindings into `packages/nitro-nfc/nitrogen/generated` (gitignored) and links the module into the example app.

### Per-machine example settings

The example's native projects contain no signing team or personal app identifier. Each developer sets them in files that Git ignores.

**iOS.** The Xcode project's `Project.xcconfig` includes `example/ios/Signing.local.xcconfig`:

```sh
cp example/ios/Signing.local.xcconfig.example example/ios/Signing.local.xcconfig
```

Set `DEVELOPMENT_TEAM` and `PRODUCT_BUNDLE_IDENTIFIER` in that file, not in Xcode's Signing & Capabilities tab, which writes them into the shared project. NFC Tag Reading needs a paid Apple Developer team.

**Android.** The app's `build.gradle.kts` reads `applicationId` from `example/android/local.properties` and falls back to `com.example.nitronfcexample`:

```properties
applicationId=com.yourname.NitroNfcExample
```

## Everyday commands

Run these from the repository root:

| Command                                     | What it does                                                                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bun example android --list-devices`        | Build, install and launch the example on a connected Android device                                                                                                            |
| `bun example ios --list-devices`            | Build and launch the example on a connected iPhone or a booted Simulator (macOS only). The Simulator has no NFC                                                                |
| `bun example start`                         | Start the dev server                                                                                                                                                           |
| `bun specs`                                 | Regenerate the Nitro bindings after changing `src/specs/*.nitro.ts`                                                                                                            |
| `bun run quality`                           | Lint, typecheck, tests and package check in one go. Run it before finishing a change; `bun release` runs it too                                                                |
| `bun run typecheck`                         | Regenerate the specs, then typecheck the package, the example and the TypeScript tests                                                                                         |
| `bun run test`                              | Run the JavaScript and TypeScript tests in `tests/`, including the React hooks                                                                                                 |
| `bun run lint`                              | Biome lint and format check (`bun run lint:fix` applies fixes)                                                                                                                 |
| `bun run check:package`                     | Pack the package into `.release/` and check the tarball contents                                                                                                               |
| `bash fuzz/run.sh [seconds]`                | Fuzz the shared C++ codecs with AddressSanitizer and UndefinedBehaviorSanitizer (default 60 s). Needs LLVM clang with libFuzzer, as on Linux; CI runs it on every pull request |
| `bun run nitro-ui <command> --root example` | Any other NitroUI CLI command for the example, e.g. `upgrade --json`                                                                                                           |

Notes:

- **Building Android from the dev server.** The Android build shortcut of `bun example start` looks for `example/node_modules/.bin/nitro-ui`, which the hoisted layout doesn't create. Build with `bun example android --list-devices` in a second terminal instead.
- **Don't run `nitro-ui module` in `example/`.** It scaffolds app-local modules under `example/Modules`. The library code belongs in `packages/nitro-nfc`.
- **Native code changes need a rebuild of the example.** Restarting the dev server isn't enough.

## Where the code lives

| Kind                                                                                    | Location                            | Why                                                                            |
| --------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------ |
| Pure byte codecs (NDEF, MIFARE value blocks and access bits)                            | `cpp/` (shared C++ HybridObjects)   | Byte-identical on both platforms. No JNI or Swift bridge on synchronous calls. |
| Radio sessions, tags and protocol loops                                                 | `android/` (Kotlin), `ios/` (Swift) | The OS NFC stacks have no C or C++ API.                                        |
| Frames needed between commands (APDU chaining, FAST_READ, ISO 15693 and FeliCa framing) | Kotlin and Swift, on the NFC thread | Saves a JavaScript round trip per command.                                     |

## Runtime lifetime on Android

A reload, or a finished Activity, closes the JavaScript runtime without running React cleanups. The Kotlin singletons would otherwise keep that runtime's listeners and its reader session, so the next runtime could not start a session. `ListenerSet`, `ReaderModeController` and `BackgroundNdefDispatcher` register with `RuntimeResources`, which closes them with the runtime: listeners are dropped, and session, launch and background tags release their connections and reject further I/O. `ignoreUntilRemoved` and the I/O timing events check its `generation`, so they never reach a runtime that did not ask for them.

`RuntimeResources` is `internal` in the NitroUI SDK, not a public API. It compiles because every module builds into the shared `:runtime` Gradle module, and NitroUI's own packages use it the same way. NitroUI 0.8.0 has no public equivalent. This is why each nitro-nfc minor version supports one NitroUI minor line, the one with the same number: nitro-nfc 0.8.x requires NitroUI 0.8.x. That line is the `nitro-ui-renderer` peer range in `packages/nitro-nfc/package.json`.

When upgrading the SDK:

1. Check that `RuntimeResources` still exists and still closes on reload.
2. Update the `catalog` and the peer ranges together.
3. Switch to a public runtime-lifecycle hook if NitroUI has added one.
4. Compare `NitroUIAppDelegate` and `NitroUISceneDelegate` in `nitro-ui-runtime`, and the starter's delegates in `nitro-ui-cli/ios`, with the previous version. `nitro-ui upgrade` reports only native project migrations. It didn't flag that NitroUI 0.7 implements `scene(_:continue:)`, which broke every `SceneDelegate` written from our README. When such a change reaches consumer apps, update the snippets in the README and in `NfcUserActivity.swift`, and describe the fix in a `BREAKING CHANGE:` footer.
5. Compare `.agents/skills/` with `template/.agents/skills/` in the new `create-nitro-ui` package and take over what changed. `nitro-ui upgrade` doesn't report skill changes either.
6. Release the upgrade as the matching minor version, such as `bun release 0.8.0` for NitroUI 0.8, and add it to the Requirements table in the README.

## Runtime lifetime on iOS

iOS has no counterpart of `RuntimeResources`. Since NitroUI 0.7, a reload unmounts the React roots before it replaces the JavaScript runtime, so effect cleanups run and the hooks stop their sessions and remove their listeners. Code outside React gets no such call. For that, the iOS code relies on object lifetime, because the reload also releases the runtime's HybridObjects:

- **Reader session.** The active session is held only weakly. Its `deinit` invalidates the CoreNFC session, which closes the sheet and frees the system reader for the next runtime.
- **Static listener sets.** The background NDEF and I/O timing listeners of a destroyed runtime stay registered until their subscriptions are removed. nitro-core drops calls into a destroyed runtime and logs them.

## iOS implementation

The Swift code in `ios/` mirrors the Kotlin code file by file: `TechnologyIo`, `TagConnection`, `ApduExchange`, `UltralightCommands`, `NfcVCommands` and the decoders are ports. It differs in these places:

- **Queues.**
  - JavaScript calls arrive on the main thread.
  - `NfcIoQueue.io` is the serial radio queue, like `NfcIoExecutor`.
  - `NfcIoQueue.session` receives the CoreNFC delegate callbacks and completion handlers. It never blocks.
  - Work on the I/O queue turns each CoreNFC completion-handler call into a blocking call with `NfcIoQueue.blocking`. Completions arrive on the session queue, so this can't deadlock, and the protocol loops stay synchronous like the Kotlin ones.
- **Two session kinds.** `PlatformReaderSession` wraps an `NFCTagReaderSession`, or an `NFCNDEFReaderSession` for `ndefOnly`. `PlatformTag` holds the CoreNFC tag of either.
- **Discovery.** Before a tag is delivered, `NdefDiscovery` connects and reads the NDEF status and message, so `getNdef()` and `cachedMessage` behave as on Android. `skipNdefCheck` skips this step.
- **Connections.** CoreNFC connects to one tag per session and has no per-technology connection or disconnect. `TagConnection` tracks the connected handle and connects the tag only when another tag is connected. There is no reconnect as on Android: CoreNFC ignores a connect to the connected tag, so a tag halted by a NAK stays silent until polling restarts. `restartPolling()` invalidates earlier tags, which then reject with `tag-lost`.
- **ISO 15693.** `NFCISO15693Tag.sendRequest` sends flags, command and data verbatim, so the raw frames of `NfcVCommands` work unchanged. CoreNFC reports UIDs big-endian; `nitro-nfc` reverses them to Android's LSB-first order.
- **Pre-checks.** `start()` rejects with a clear message when `NFCReaderUsageDescription` is missing. `NfcF` is left out of polling without FeliCa system codes in `Info.plist`, because iOS would refuse the whole session.

### Device verification checklist

The Simulator compiles the code but can't read tags. Check these on an iPhone after changing the iOS code:

- NDEF read and write on an NTAG, in a tag session and in an `ndefOnly` session (with only the `TAG` entitlement).
- `MifareUltralight`:
  - `getVersion`, then `readPageRange` with FAST_READ.
  - The WRITE ACK format.
  - A NAK, such as GET_VERSION on an original Ultralight. CoreNFC can't wake the halted tag (connecting to the connected tag has no effect), so the error should point to `restartPolling()`. Check whether later commands fail with `tag-lost` or `io-failure`.
- `IsoDep`: PPSE on a payment card, including `61xx` chaining. Also a DESFire card reached through `NFCMiFareTag`.
- `NfcV`:
  - `getSystemInfo` and `readBlocks`.
  - An addressed `sendRequest`, which carries the LSB-first UID.
- `NfcF`: responses come without the length byte.
- Several tags at once, `restartPolling`, cancelling the sheet, and the 60 second timeout: each reports the right invalidation reason.
- `Nfc.addOnIoTimingListener` events.

## App builds in CI

Two workflows build the example app whenever the module, the example or the dependencies change. They are the only checks that compile all of our native code against the real NitroUI SDK, so they catch breaking SDK changes that the regression tests miss:

- [`build-example-android.yml`](.github/workflows/build-example-android.yml) builds the Release app for `arm64-v8a`, including R8 and lint.
- [`build-example-ios.yml`](.github/workflows/build-example-ios.yml) builds the Debug app for an `arm64` Simulator on a macOS runner.

Neither can test NFC, so check the changes on real devices as well. Don't make them required checks, because they don't run on every pull request.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `perf:`, `docs:`, `chore:` …). The changelog and the version bump are generated from them.

## Releasing

Releases are cut locally with [release-it](https://github.com/release-it/release-it) and published to npm by GitHub Actions:

1. On an up-to-date, clean `master`, run `bun release` (or `bun release minor`, `bun release --dry-run`). It does the following:
   - Runs `bun run quality`: lint, typecheck, tests and the package check.
   - Bumps the version in the root and `packages/nitro-nfc/package.json`, and refreshes `bun.lock`.
   - Updates `CHANGELOG.md`.
   - Commits `chore: release x.y.z`, tags `vx.y.z` and pushes.
   - Creates the GitHub release. That needs a `GITHUB_TOKEN` in the environment; otherwise release-it asks to open the release page in the browser.
2. The `v*` tag triggers [`release.yml`](.github/workflows/release.yml), which runs three jobs:
   - `verify` checks that the tag matches the package version, runs lint, typechecking and the JavaScript, Kotlin and Swift regression suites on the tagged commit, and packs the tarball with `bun pm pack`. It has no `npm` environment and no OIDC token, so the tooling it runs (Bun, Biome, TypeScript, nitrogen) never sees an npm credential. That tooling still builds the tarball, though, so it can still change what gets published.
   - `fuzz` fuzzes the shared C++ codecs of the tagged commit for 60 seconds, as CI does. `bun release` pushes past the required checks of `master`, so this is what keeps a fuzz failure from being published.
   - `publish` waits for both and runs no repository code. It downloads the tarball, checks that it holds the tagged version of `nitro-nfc`, and runs `npm publish --provenance` on it. Versions containing a `-` go to the `next` dist-tag.

   Only `publish` uses the `npm` environment, which accepts only `v*` tags. The `release tags` ruleset lets only admins create those.

To test a release without publishing, run the Release workflow manually (`workflow_dispatch`) before running `bun release`. It runs `verify` and `fuzz`, then `publish-dry-run`: the same steps as `publish`, without the real release environment, ending in `npm publish --dry-run`. The dry run also fails when the version is already on npm.

### What gets published

`scripts/prepack.ts` runs before every pack. It copies the root `README.md` and `LICENSE` into the package. The tarball contains:

- `src`, `cpp`, `ios`, `android/src`
- `Package.swift` and `nitro.json`
- `README.md` and `LICENSE`

`nitrogen/generated` is not published. Every consuming app generates the bindings into the installed package with its own `nitro-ui prepare`: its `postinstall`, and the CLI's `ios` and `android` commands. The CLI regenerates whenever the bindings are missing, and on an app's first prepare. Until then the `#nitro/*` imports in `src/specs` do not resolve, so the app cannot typecheck or bundle. `bun run check:package` fails if anything required is missing, or if generated or local files leak in.

## NFC regression tests

Run `bun run test`, `bash tests/android/run.sh` and `bash tests/ios/run.sh` from the root. The host tests need a JDK, `kotlinc` and Swift 6. They compile the production exchange logic against local stand-ins for the radio and generated bindings. They do not require a device.

The hooks run on real React. `tests/support/renderHook.ts` mounts a hook with [`test-renderer`](https://github.com/mdjastrzebski/test-renderer) and React's `act`, and `tests/support/fakeNfc.ts` stands in for the native `Nfc` root, typed against the specs. Write tests of the public API in TypeScript, so a changed API fails the typecheck too. Bun's `mock.module` applies to every test file of a run, so mock the `Nfc` spec only there, and don't mock `react`.

Check actual NFC discovery, cancellation and tag writes on physical devices before release.
