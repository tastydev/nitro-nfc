#include "HybridMifareClassicCodec.hpp"

#include "ArrayBufferBytes.hpp"
#include "NumberArguments.hpp"
#include "core/MifareAccessBits.hpp"
#include "core/MifareValueBlock.hpp"
#include "core/NfcErrors.hpp"

#include <algorithm>
#include <array>
#include <string>
#include <string_view>

namespace margelo::nitro::nitronfc {

namespace core = ::nitronfc::core;

namespace {
  constexpr size_t kBlockSize = 16;
  constexpr size_t kKeySize = 6;
  constexpr size_t kAccessBitsOffset = 6;
  constexpr size_t kGeneralPurposeByteOffset = 9;
  constexpr size_t kKeyBOffset = 10;

  void requireSize(const ArrayBuffer& buffer, size_t size, std::string_view field) {
    if (buffer.size() != size) {
      core::throwInvalidArgument(std::string(field) + " must be " + std::to_string(size) + " bytes.");
    }
  }

  uint8_t toCondition(double value, std::string_view field) {
    const uint8_t condition = NumberArguments::toByte(value, field);
    if (condition > 7) core::throwInvalidArgument(std::string(field) + " must be from 0 to 7.");
    return condition;
  }
} // namespace

ArrayBuffer HybridMifareClassicCodec::encodeValueBlock(double value, double address) {
  const std::array<uint8_t, 16> block = core::MifareValueBlock::encode(NumberArguments::toInt32(value, "The value"),
                                                                       NumberArguments::toByte(address, "The address"));
  return ArrayBuffer::copy(block.data(), block.size());
}

std::optional<MifareClassicValueBlock> HybridMifareClassicCodec::decodeValueBlock(const ArrayBuffer& block) {
  requireSize(block, kBlockSize, "A value block");
  const std::optional<core::MifareValueBlock::Content> content = core::MifareValueBlock::decode(block.data());
  if (!content.has_value()) return std::nullopt;
  return MifareClassicValueBlock(static_cast<double>(content->value), static_cast<double>(content->address));
}

ArrayBuffer HybridMifareClassicCodec::encodeSectorTrailer(const MifareClassicSectorTrailer& trailer, bool allowPermanentLock) {
  requireSize(trailer.keyA, kKeySize, "Key A");
  requireSize(trailer.keyB, kKeySize, "Key B");
  const std::array<uint8_t, 4> conditions = {
    toCondition(trailer.access.block0, "The block 0 access condition"),
    toCondition(trailer.access.block1, "The block 1 access condition"),
    toCondition(trailer.access.block2, "The block 2 access condition"),
    toCondition(trailer.access.trailer, "The trailer access condition"),
  };
  if (!allowPermanentLock && !core::MifareAccessBits::keepsAccessBitsWritable(conditions[3])) {
    core::throwInvalidArgument("The trailer access condition " + std::to_string(conditions[3]) +
                               " locks this sector's access bits forever. Use 1, 3 or 5, or pass allowPermanentLock.");
  }
  const uint8_t generalPurposeByte = NumberArguments::toByte(trailer.generalPurposeByte, "The general purpose byte");
  const std::array<uint8_t, 3> accessBits = core::MifareAccessBits::encode(conditions);

  std::array<uint8_t, kBlockSize> block{};
  std::copy_n(trailer.keyA.data(), kKeySize, block.begin());
  std::copy(accessBits.begin(), accessBits.end(), block.begin() + kAccessBitsOffset);
  block[kGeneralPurposeByteOffset] = generalPurposeByte;
  std::copy_n(trailer.keyB.data(), kKeySize, block.begin() + kKeyBOffset);
  return ArrayBuffer::copy(block.data(), block.size());
}

std::optional<MifareClassicSectorTrailer> HybridMifareClassicCodec::decodeSectorTrailer(const ArrayBuffer& block) {
  requireSize(block, kBlockSize, "A sector trailer");
  const uint8_t* bytes = block.data();
  const std::optional<std::array<uint8_t, 4>> conditions = core::MifareAccessBits::decode(bytes + kAccessBitsOffset);
  if (!conditions.has_value()) return std::nullopt;
  MifareClassicAccessConditions access((*conditions)[0], (*conditions)[1], (*conditions)[2], (*conditions)[3]);
  return MifareClassicSectorTrailer(ArrayBuffer::copy(bytes, kKeySize), access, bytes[kGeneralPurposeByteOffset],
                                    ArrayBuffer::copy(bytes + kKeyBOffset, kKeySize));
}

} // namespace margelo::nitro::nitronfc
