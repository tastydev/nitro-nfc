#pragma once

#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>

namespace nitronfc::core {

/// UTF-8 and UTF-16 helpers for NDEF text, URI and type fields.
class Utf8 final {
public:
  /// Decodes the code point at `position` and advances past it. Returns `std::nullopt` for an
  /// invalid, overlong or truncated sequence, advancing by one byte.
  static std::optional<char32_t> decode(const uint8_t* data, size_t size, size_t& position);
  /// Appends one code point as UTF-8.
  static void append(std::string& output, char32_t codePoint);
  /// Copies UTF-8 bytes, replacing invalid sequences with U+FFFD like Android's decoder.
  static std::string sanitize(const uint8_t* data, size_t size);
  /// Converts UTF-16 bytes to UTF-8, replacing unpaired surrogates with U+FFFD. A leading byte
  /// order mark selects the endianness and is dropped; without one, `bigEndian` applies.
  static std::string fromUtf16(const uint8_t* data, size_t size, bool bigEndian);
};

} // namespace nitronfc::core
