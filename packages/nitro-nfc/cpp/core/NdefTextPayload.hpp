#pragma once

#include "Bytes.hpp"
#include "NdefTextContent.hpp"

#include <optional>
#include <string>

namespace nitronfc::core {

/// Encodes and decodes the payload of an NFC Forum text record (well-known type `T`).
class NdefTextPayload final {
public:
  /// Encodes UTF-8 text with its language code. Throws `invalid-argument` when the language code
  /// is longer than 63 bytes or is not ASCII.
  static Bytes encode(const std::string& text, const std::string& languageCode);
  /// Decodes a UTF-8 or UTF-16 text payload. Returns `std::nullopt` when the payload is truncated
  /// or its language code is not ASCII. Invalid text bytes become U+FFFD.
  static std::optional<NdefTextContent> decode(const Bytes& payload);
};

} // namespace nitronfc::core
