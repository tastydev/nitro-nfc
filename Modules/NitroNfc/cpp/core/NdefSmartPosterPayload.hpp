#pragma once

#include "Bytes.hpp"
#include "NdefSmartPosterContent.hpp"

#include <optional>

namespace nitronfc::core {

/// Encodes and decodes the payload of an NFC Forum Smart Poster record (well-known type `Sp`),
/// a nested NDEF message with URI, title (`T`), action (`act`), size (`s`) and type (`t`) records.
class NdefSmartPosterPayload final {
public:
  /// Encodes a Smart Poster. Throws `invalid-argument` for an empty URI or an invalid title.
  static Bytes encode(const NdefSmartPosterContent& poster);
  /// Decodes a Smart Poster. Returns `std::nullopt` when the nested message is malformed or has no
  /// URI record. Unknown action values are dropped.
  static std::optional<NdefSmartPosterContent> decode(const Bytes& payload);
};

} // namespace nitronfc::core
