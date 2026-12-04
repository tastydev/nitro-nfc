#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <optional>

namespace nitronfc::core {

/// The MIFARE Classic value block format: value, inverted value, value (each 4 bytes, little
/// endian), then address, inverted address, address, inverted address.
class MifareValueBlock final {
public:
  /// The decoded content of a value block.
  struct Content {
    int32_t value;
    uint8_t address;
  };

  /// Encodes a value and address as a 16-byte block.
  static std::array<uint8_t, 16> encode(int32_t value, uint8_t address);
  /// Decodes a 16-byte block. Returns `std::nullopt` when the redundant copies disagree.
  static std::optional<Content> decode(const uint8_t* block);
};

} // namespace nitronfc::core
