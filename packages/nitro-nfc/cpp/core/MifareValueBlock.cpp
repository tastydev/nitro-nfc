#include "MifareValueBlock.hpp"

namespace nitronfc::core {

namespace {
  void writeLittleEndian(std::array<uint8_t, 16>& block, size_t offset, uint32_t value) {
    block[offset] = static_cast<uint8_t>(value & 0xFF);
    block[offset + 1] = static_cast<uint8_t>((value >> 8) & 0xFF);
    block[offset + 2] = static_cast<uint8_t>((value >> 16) & 0xFF);
    block[offset + 3] = static_cast<uint8_t>((value >> 24) & 0xFF);
  }

  uint32_t readLittleEndian(const uint8_t* block, size_t offset) {
    return static_cast<uint32_t>(block[offset]) | (static_cast<uint32_t>(block[offset + 1]) << 8) |
           (static_cast<uint32_t>(block[offset + 2]) << 16) | (static_cast<uint32_t>(block[offset + 3]) << 24);
  }
} // namespace

std::array<uint8_t, 16> MifareValueBlock::encode(int32_t value, uint8_t address) {
  const auto bits = static_cast<uint32_t>(value);
  std::array<uint8_t, 16> block{};
  writeLittleEndian(block, 0, bits);
  writeLittleEndian(block, 4, ~bits);
  writeLittleEndian(block, 8, bits);
  block[12] = address;
  block[13] = static_cast<uint8_t>(~address);
  block[14] = address;
  block[15] = static_cast<uint8_t>(~address);
  return block;
}

std::optional<MifareValueBlock::Content> MifareValueBlock::decode(const uint8_t* block) {
  const uint32_t value = readLittleEndian(block, 0);
  const uint32_t inverted = readLittleEndian(block, 4);
  const uint32_t copy = readLittleEndian(block, 8);
  if (value != copy || value != ~inverted) return std::nullopt;
  const uint8_t address = block[12];
  const auto invertedAddress = static_cast<uint8_t>(~address);
  if (block[13] != invertedAddress || block[14] != address || block[15] != invertedAddress) return std::nullopt;
  return Content{static_cast<int32_t>(value), address};
}

} // namespace nitronfc::core
