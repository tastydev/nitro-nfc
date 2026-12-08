#pragma once

#include "Bytes.hpp"

#include <cstdint>
#include <string>

namespace nitronfc::core {

/// One NDEF record as stored on a tag. `type` holds the type bytes unchanged, one `char` per byte.
struct NdefRawRecord {
  uint8_t tnf = 0;
  std::string type;
  Bytes id;
  Bytes payload;
};

} // namespace nitronfc::core
