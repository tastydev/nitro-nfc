# nitro-nfc

This repository publishes the `nitro-nfc` NitroUI module to npm. It is a Bun workspace with dependencies hoisted to the root `node_modules`:

- `packages/nitro-nfc/`: the published package, with its specs (`src/specs/*.nitro.ts`), TypeScript API, shared C++ (`cpp/`), Kotlin (`android/src/`), Swift (`ios/`), `Package.swift` and `nitro.json`.
- `example/`: the NitroUI demo app, which is the app root for every `nitro-ui` command. It depends on `nitro-nfc` via `workspace:*`.
- The root holds only tooling and docs: release-it config, Biome, `scripts/`, `fuzz/` (the libFuzzer harness for the C++ codecs), `.github/workflows/`, README, CONTRIBUTING. The SDK versions are pinned once, in the root `package.json` `catalog`.

Run NitroUI CLI commands from the repository root with `--root example`, or from inside `example/`.

Before working on the app, run `bun run nitro-ui upgrade --json --root example` to check whether an SDK upgrade needs native project changes. When migrations are pending, read the skill and guides returned by that command. Apply them within the user's requested scope, or report the pending work. Do not mark migrations complete until their native changes have been validated. An SDK upgrade also means updating the root `catalog` and the peer ranges in `packages/nitro-nfc/package.json`, checking the SDK-internal `RuntimeResources` use, and comparing the iOS app and scene delegates with the previous SDK version, all described in CONTRIBUTING.md. The upgrade command doesn't report breaking delegate changes.

Use the [nitro-ui skill](.agents/skills/nitro-ui/SKILL.md) to find and read the SDK guides and package documentation relevant to the task. Where a skill says "the app root", use `example/`.

Use [nitro-ui-migrate-react-native](.agents/skills/nitro-ui-migrate-react-native/SKILL.md) when porting an existing React Native or Expo app from source.

Use [nitro-ui-performance](.agents/skills/nitro-ui-performance/SKILL.md) when adding remote images, reviewing a feature for performance, or profiling the app.

`example/ios/` and `example/android/` are permanent, user-owned native projects. Native app settings and delegate customizations belong in those projects. The library's native code lives in `packages/nitro-nfc/`, not in the app. `example/.nitro/` contains disposable build metadata and links to those sources. After changing specs or module configuration, run `bun specs` (bindings only) or `bun run nitro-ui prepare --root example`. Do not edit generated files in `.nitro/` or `nitrogen/generated/`.

When NitroUI seems to be missing a feature, prop, or API, start with [nitro-ui-missing-api](.agents/skills/nitro-ui-missing-api/SKILL.md). For native functionality, use [nitro-ui-native-code](.agents/skills/nitro-ui-native-code/SKILL.md), applied to `packages/nitro-nfc/`. Do not run `nitro-ui module` in `example/`: it scaffolds app-local modules under `example/Modules` and adds workspaces to a workspace member.

Before finishing a change, run `bun run quality`: lint, typecheck, the tests in `tests/` and the package check. Cover changes to the hooks and other public API with tests there. After changing `packages/nitro-nfc/cpp/core/`, also run `bash fuzz/run.sh` where LLVM clang with libFuzzer is available; otherwise say that CI's fuzz job will be its first run. Use Conventional Commits; releases are cut with `bun release` (see CONTRIBUTING.md).
