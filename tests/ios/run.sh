#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../.."
src=packages/nitro-nfc/ios
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
# Stand in for CoreNFC and Nitro on the host. Compile unmodified production exchange logic.
swiftc -emit-module -module-name NitroModules tests/ios/NitroModules.swift -emit-module-path "$out/NitroModules.swiftmodule"
swiftc -parse-as-library -emit-module -emit-object -module-name CoreNFC tests/ios/CoreNFC.swift -emit-module-path "$out/CoreNFC.swiftmodule" -o "$out/CoreNFC.o"
swiftc -I "$out" "$out/CoreNFC.o" "$src"/{ApduExchange,ApduFrame,NfcError,NumberArguments,DiscoveryBatch,FrameBatch}.swift tests/ios/main.swift -o "$out/regressions"
"$out/regressions"
