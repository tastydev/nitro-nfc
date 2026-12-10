#!/usr/bin/env bash
# Fuzzes the shared C++ codecs (packages/nitro-nfc/cpp/core) with libFuzzer, AddressSanitizer and
# UndefinedBehaviorSanitizer, starting from a few valid messages. Needs LLVM clang with libFuzzer; on
# Ubuntu that is clang-<n> plus libclang-rt-<n>-dev. Apple's Xcode clang has no libFuzzer.
#
# Usage: bash fuzz/run.sh [seconds]    Default: 60. Set CXX to pick the compiler.
# A crash writes the failing input to fuzz/build/crash-*; pass that file to fuzz/build/ndef-fuzzer to replay it.
set -euo pipefail

seconds="${1:-60}"
root="$(cd "$(dirname "$0")/.." && pwd)"
core="$root/packages/nitro-nfc/cpp/core"
build="$root/fuzz/build"
corpus="$build/corpus"
mkdir -p "$corpus"

# The defines make reads past a container's size fail even inside its capacity, where AddressSanitizer
# alone sees valid memory: _GLIBCXX_* for libstdc++ (Linux), _LIBCPP_* for libc++ (LLVM, Android NDK).
"${CXX:-clang++}" -std=c++20 -g -O1 \
  -fsanitize=fuzzer,address,undefined -fno-sanitize-recover=all \
  -D_GLIBCXX_SANITIZE_VECTOR -D_GLIBCXX_ASSERTIONS \
  -D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_EXTENSIVE \
  -I "$core" "$root/fuzz/NdefFuzzer.cpp" "$core"/*.cpp \
  -o "$build/ndef-fuzzer"

# Valid inputs, so the fuzzer starts from the layouts real tags use. The fuzzer adds what it finds.
seed() { printf '%b' "$2" > "$corpus/seed-$1"; }
# Short records: UTF-8 text "Hello" (en), URI https://example.com, and UTF-16 text with a byte order mark.
seed text '\xd1\x01\x08T\x02enHello'
seed uri '\xd1\x01\x0cU\x04example.com'
seed text-utf16 '\xd1\x01\x09T\x82en\xfe\xff\x00H\x00i'
# A Smart Poster holding a URI, a title and an action.
seed smart-poster '\xd1\x02\x23Sp\x91\x01\x0cU\x04example.com\x11\x01\x08T\x02enHello\x51\x03\x01act\x00'
# A MIME record in three chunks.
seed chunked '\xb2\x0a\x03text/plainabc\x36\x00\x02de\x56\x00\x01f'
# An external record with a 4-byte payload length and an id.
seed long-with-id '\xcc\x0f\x00\x00\x00\x0b\x02android.com:pkgidcom.example'
# A 300-byte payload, which the encoder also writes with a 4-byte length.
seed long-payload "\\xc2\\x0a\\x00\\x00\\x01\\x2ctext/plain$(printf '%300s' '' | tr ' ' A)"
# MIFARE Classic: a value block (value 5, address 4) and a sector trailer in transport configuration.
seed value-block '\x05\x00\x00\x00\xfa\xff\xff\xff\x05\x00\x00\x00\x04\xfb\x04\xfb'
seed sector-trailer '\xff\xff\xff\xff\xff\xff\xff\x07\x80\x69\xff\xff\xff\xff\xff\xff'

"$build/ndef-fuzzer" -max_total_time="$seconds" -artifact_prefix="$build/" "$corpus"
