#pragma once

#include <array>
#include <cstdint>
#include <optional>

namespace nitronfc::core {

/// The MIFARE Classic access bits (sector trailer bytes 6–8). Each condition is
/// `C1 << 2 | C2 << 1 | C3` for groups 0–2 (data blocks) and 3 (the trailer), as in the NXP
/// datasheet. Every bit is stored together with its inverted copy.
class MifareAccessBits final {
public:
  /// Encodes four conditions, each 0–7, as the three access bytes.
  static std::array<uint8_t, 3> encode(const std::array<uint8_t, 4>& conditions);
  /// Decodes the three access bytes. Returns `std::nullopt` when an inverted copy disagrees.
  static std::optional<std::array<uint8_t, 4>> decode(const uint8_t* bytes);
  /// Whether a trailer condition keeps the access bits writable: only 001, 011 and 101.
  /// Every other trailer condition locks the sector's access conditions forever.
  static bool keepsAccessBitsWritable(uint8_t trailerCondition);
};

} // namespace nitronfc::core
