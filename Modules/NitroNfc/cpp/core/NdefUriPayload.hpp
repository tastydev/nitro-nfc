#pragma once

#include "Bytes.hpp"

#include <optional>
#include <string>

namespace nitronfc::core {

/// Encodes and decodes the payload of an NFC Forum URI record (well-known type `U`).
class NdefUriPayload final {
public:
  /// Encodes a URI, abbreviating the longest matching prefix of the URI RTD table. Throws
  /// `invalid-argument` for an empty URI.
  static Bytes encode(const std::string& uri);
  /// Decodes a URI payload. Returns `std::nullopt` for an empty payload or an unassigned
  /// identifier code, like Android's `NdefRecord.toUri()`.
  static std::optional<std::string> decode(const Bytes& payload);
};

} // namespace nitronfc::core
