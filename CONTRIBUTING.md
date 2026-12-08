# Contributing

## Repository layout

```
/                         private workspace root: tooling, docs, release config
├─ packages/nitro-nfc/    the published npm package (a NitroUI module)
│  ├─ src/                TypeScript API; src/specs/*.nitro.ts are the Nitro specs
│  ├─ cpp/                shared C++ HybridObjects (NDEF and MIFARE codecs)
│  ├─ android/src/        Kotlin implementation
│  ├─ ios/                Swift implementation (stubs for now)
│  ├─ Package.swift       SwiftPM manifest that NitroUI evaluates from the app's .nitro/native
│  └─ nitro.json          Nitrogen config ("environment": "bare")
├─ example/               NitroUI demo app that depends on nitro-nfc via workspace:*
│  ├─ src/                app code
│  └─ ios/ android/       permanent native host projects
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

## Everyday commands

Run these from the repository root:

| Command | What it does |
|---|---|
| `bun example android` | Build, install and launch the example on a connected Android device |
| `bun example ios` | The same on iOS (macOS only) |
| `bun example start` | Start the dev server |
| `bun specs` | Regenerate the Nitro bindings after changing `src/specs/*.nitro.ts` |
| `bun run typecheck` | Regenerate the specs, then typecheck the package and the example |
| `bun run lint` | Biome lint and format check (`bun run lint:fix` applies fixes) |
| `bun run check:package` | Pack the package into `.release/` and check the tarball contents |
| `bun run nitro-ui <command> --root example` | Any other NitroUI CLI command for the example, e.g. `upgrade --json` |

Notes:
- **Building Android from the dev server.** The Android build shortcut of `bun example start` looks for `example/node_modules/.bin/nitro-ui`, which the hoisted layout doesn't create. Build with `bun example android` in a second terminal instead.
- **Don't run `nitro-ui module` in `example/`.** It scaffolds app-local modules under `example/Modules`. The library code belongs in `packages/nitro-nfc`.
- **Native code changes need a rebuild of the example.** Restarting the dev server isn't enough.

## Where the code lives

| Kind | Location | Why |
|---|---|---|
| Pure byte codecs (NDEF, MIFARE value blocks and access bits) | `cpp/` (shared C++ HybridObjects) | Byte-identical on both platforms. No JNI or Swift bridge on synchronous calls. |
| Radio sessions, tags and protocol loops | `android/` (Kotlin), later `ios/` (Swift) | The OS NFC stacks have no C or C++ API. |
| Frames needed between commands (APDU chaining, FAST_READ, ISO 15693 and FeliCa framing) | Kotlin and Swift, on the NFC thread | Saves a JavaScript round trip per command. |

## Runtime lifetime on Android

A reload, or a finished Activity, closes the JavaScript runtime without running React cleanups. The Kotlin singletons would otherwise keep that runtime's listeners and its reader session, so the next runtime could not start a session. `ListenerSet`, `ReaderModeController` and `BackgroundNdefDispatcher` register with `RuntimeResources`, which closes them with the runtime: listeners are dropped, and session, launch and background tags release their connections and reject further I/O. `ignoreUntilRemoved` and the I/O timing events check its `generation`, so they never reach a runtime that did not ask for them.

`RuntimeResources` is `internal` in the NitroUI SDK, not a public API. It compiles because every module builds into the shared `:runtime` Gradle module, and NitroUI's own packages use it the same way. NitroUI 0.4.0 has no public equivalent. This is why each release supports one NitroUI minor line, which is the `nitro-ui-renderer` peer range in `packages/nitro-nfc/package.json`.

When upgrading the SDK:
1. Check that `RuntimeResources` still exists and still closes on reload.
2. Update the `catalog` and the peer ranges together.
3. Switch to a public runtime-lifecycle hook if NitroUI has added one.

## iOS phase

The Swift files in `ios/` compile against the generated specs but only stub the API. Each file lists its CoreNFC mapping. To finish iOS on physical iPhones:

1. **Regenerate and check the stubs.** Run `bun run nitro-ui prepare --root example` with Xcode available, then fix any stub signature drift.
2. **Edit `example/ios/`**, and document the same steps in the README for consumers:
   - Add `NFCReaderUsageDescription` to `Info.plist`.
   - Add the entitlement `com.apple.developer.nfc.readersession.formats = [NDEF, TAG]`.
   - Add `com.apple.developer.nfc.readersession.iso7816.select-identifiers` (the AIDs the app selects) and `com.apple.developer.nfc.readersession.felica.systemcodes` if needed.
   - For launch tags, add associated domains for the launch URI and forward `SceneDelegate.scene(_:continue:)` with `ndefMessagePayload`.
3. **Implement the reader session.** Wrap `NFCTagReaderSession` in `HybridNfcReaderSession`, using a dedicated serial `DispatchQueue` and CoreNFC's async APIs.
4. **Verify on a device:**
   - FeliCa packets go without the length byte.
   - Whether `NFCISO15693Tag.sendRequest` inserts the UID for addressed requests.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `perf:`, `docs:`, `chore:` …). The changelog and the version bump are generated from them.

## Releasing

Releases are cut locally with [release-it](https://github.com/release-it/release-it) and published to npm by GitHub Actions:

1. On an up-to-date, clean `master`, run `bun release` (or `bun release minor`, `bun release --dry-run`). It does the following:
   - Runs lint, typecheck and the package check.
   - Bumps the version in the root and `packages/nitro-nfc/package.json`, and refreshes `bun.lock`.
   - Updates `CHANGELOG.md`.
   - Commits `chore: release x.y.z`, tags `vx.y.z` and pushes.
   - Creates the GitHub release. That needs a `GITHUB_TOKEN` in the environment; otherwise release-it asks to open the release page in the browser.
2. The `v*` tag triggers [`release.yml`](.github/workflows/release.yml). It checks that the tag matches the package version, runs the checks again, packs the tarball with `bun pm pack`, and runs `npm publish --provenance` on it. Versions containing a `-` go to the `next` dist-tag.

To test the publish job without publishing, run the Release workflow manually (`workflow_dispatch`). That runs `npm publish --dry-run`.

### Publishing setup (one-time)

The workflow publishes with npm [trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC), so no long-lived npm token is stored. npm can only trust a publisher for a package that already exists, so the very first version needs a token:

1. Create a granular npm access token with publish rights, and store it as the `NPM_TOKEN` secret of the `npm` environment in the GitHub repository.
2. Release the first version as described above.
3. On npmjs.com, open `nitro-nfc` → Settings → Trusted Publisher and add GitHub Actions:
   - Repository `tastydev/nitro-nfc`
   - Workflow `release.yml`
   - Environment `npm`
4. Delete the `NPM_TOKEN` secret and revoke the token.

### What gets published

`scripts/prepack.ts` runs before every pack. It regenerates `nitrogen/generated` and copies the root `README.md` and `LICENSE` into the package. The tarball contains:
- `src`, `cpp`, `ios`, `android/src`
- `nitrogen/generated`
- `Package.swift` and `nitro.json`
- `README.md` and `LICENSE`

Consuming apps regenerate the bindings with their own `nitro-ui prepare`, so the shipped `nitrogen/generated` only matters before that first prepare. `bun run check:package` fails if anything required is missing or local files leak in.
