#pragma once

#include "NdefRawRecord.hpp"

#include <cstddef>
#include <cstdint>
#include <vector>

namespace nitronfc::core {

/// Decodes NDEF message bytes into records, reassembling chunked records. Decoding stops at the
/// record with the ME flag; bytes after it are ignored.
class NdefMessageDecoder final {
public:
  /// Decodes the message. Throws `invalid-argument` for empty, truncated or malformed input.
  static std::vector<NdefRawRecord> decode(const uint8_t* data, size_t size);
};

} // namespace nitronfc::core
