#pragma once

#include <NitroNfc/HybridMifareClassicCodecSpec.hpp>

#include <optional>

namespace margelo::nitro::nitronfc {

/// The shared C++ implementation of `MifareClassicCodec`. Every member is static and synchronous.
class HybridMifareClassicCodec final : public HybridMifareClassicCodecSpec {
public:
  HybridMifareClassicCodec() = default;

public:
  static ArrayBuffer encodeValueBlock(double value, double address);
  static std::optional<MifareClassicValueBlock> decodeValueBlock(const ArrayBuffer& block);
  static ArrayBuffer encodeSectorTrailer(const MifareClassicSectorTrailer& trailer, bool allowPermanentLock);
  static std::optional<MifareClassicSectorTrailer> decodeSectorTrailer(const ArrayBuffer& block);
};

} // namespace margelo::nitro::nitronfc
