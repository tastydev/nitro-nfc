#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../.."
src=packages/nitro-nfc/android/src/main/java/com/margelo/nitro/nitronfc
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
kotlinc tests/android/*.kt "$src"/{ApduExchange,ApduFrame,TechnologyIo,TagConnection,TimeoutTechnology,NumberArguments,NfcException,NfcErrorCode,BackgroundNdefDispatcher,NitroNfcActivityInitializer,NfcLaunchState,HybridNfcReaderSession,ReaderSessionState,ReaderModeController}.kt -include-runtime -d "$out/tests.jar"
java -jar "$out/tests.jar"
