#pragma once

#include <string>

namespace nitronfc::core {

/// The decoded content of an NFC Forum text record.
struct NdefTextContent {
  std::string text;
  std::string languageCode;
};

} // namespace nitronfc::core
