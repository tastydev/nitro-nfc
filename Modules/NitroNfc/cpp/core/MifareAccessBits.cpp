#include "MifareAccessBits.hpp"

namespace nitronfc::core {

namespace {
  bool bit(uint8_t byte, unsigned index) {
    return ((byte >> index) & 1) != 0;
  }
} // namespace

// Layout per group i (0-3), from the NXP MF1S50 datasheet:
//   byte 6: bit i = !C1, bit 4+i = !C2
//   byte 7: bit i = !C3, bit 4+i = C1
//   byte 8: bit i = C2,  bit 4+i = C3
std::array<uint8_t, 3> MifareAccessBits::encode(const std::array<uint8_t, 4>& conditions) {
  uint8_t byte6 = 0;
  uint8_t byte7 = 0;
  uint8_t byte8 = 0;
  for (unsigned group = 0; group < 4; group++) {
    const uint8_t condition = conditions[group];
    const bool c1 = bit(condition, 2);
    const bool c2 = bit(condition, 1);
    const bool c3 = bit(condition, 0);
    if (!c1) byte6 |= static_cast<uint8_t>(1u << group);
    if (!c2) byte6 |= static_cast<uint8_t>(1u << (4 + group));
    if (!c3) byte7 |= static_cast<uint8_t>(1u << group);
    if (c1) byte7 |= static_cast<uint8_t>(1u << (4 + group));
    if (c2) byte8 |= static_cast<uint8_t>(1u << group);
    if (c3) byte8 |= static_cast<uint8_t>(1u << (4 + group));
  }
  return {byte6, byte7, byte8};
}

std::optional<std::array<uint8_t, 4>> MifareAccessBits::decode(const uint8_t* bytes) {
  const uint8_t byte6 = bytes[0];
  const uint8_t byte7 = bytes[1];
  const uint8_t byte8 = bytes[2];
  std::array<uint8_t, 4> conditions{};
  for (unsigned group = 0; group < 4; group++) {
    const bool c1 = bit(byte7, 4 + group);
    const bool c2 = bit(byte8, group);
    const bool c3 = bit(byte8, 4 + group);
    if (bit(byte6, group) == c1 || bit(byte6, 4 + group) == c2 || bit(byte7, group) == c3) {
      return std::nullopt;
    }
    conditions[group] = static_cast<uint8_t>((c1 ? 4 : 0) | (c2 ? 2 : 0) | (c3 ? 1 : 0));
  }
  return conditions;
}

bool MifareAccessBits::keepsAccessBitsWritable(uint8_t trailerCondition) {
  return trailerCondition == 1 || trailerCondition == 3 || trailerCondition == 5;
}

} // namespace nitronfc::core
