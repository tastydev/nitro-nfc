#pragma once

#include "NdefTextContent.hpp"

#include <cstdint>
#include <optional>
#include <string>
#include <vector>

namespace nitronfc::core {

/// The decoded content of an NFC Forum Smart Poster record.
struct NdefSmartPosterContent {
  std::string uri;
  std::vector<NdefTextContent> titles;
  std::optional<uint8_t> action;
  std::optional<uint32_t> size;
  std::optional<std::string> mimeType;
};

} // namespace nitronfc::core
