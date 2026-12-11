#pragma once

#include "NdefRawRecord.hpp"

#include <cstddef>
#include <cstdint>
#include <vector>

namespace nitronfc::core {

/// Decodes NDEF message bytes into records, reassembling chunked records. The input must be exactly
/// one message, ending with the record that has the ME flag, and every record must follow the
/// encoder's rules for its TNF, as Android's `NdefMessage` requires.
class NdefMessageDecoder final {
public:
  /// Decodes the message. Throws `invalid-argument` for empty, truncated or malformed input, for bytes
  /// after the message, and for records the encoder would reject.
  static std::vector<NdefRawRecord> decode(const uint8_t* data, size_t size);
};

} // namespace nitronfc::core
