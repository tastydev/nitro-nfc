#include "Latin1.hpp"

#include "NfcErrors.hpp"
#include "Utf8.hpp"

#include <cstdint>
#include <optional>

namespace nitronfc::core {

std::string Latin1::toUtf8(std::string_view bytes) {
  std::string output;
  output.reserve(bytes.size());
  for (const char character : bytes) {
    Utf8::append(output, static_cast<uint8_t>(character));
  }
  return output;
}

std::string Latin1::fromUtf8(std::string_view text, std::string_view field) {
  const auto* data = reinterpret_cast<const uint8_t*>(text.data());
  std::string output;
  output.reserve(text.size());
  size_t position = 0;
  while (position < text.size()) {
    const std::optional<char32_t> codePoint = Utf8::decode(data, text.size(), position);
    if (!codePoint.has_value()) {
      throwInvalidArgument(std::string(field) + " is not valid UTF-8.");
    }
    if (*codePoint > 0xFF) {
      throwInvalidArgument(std::string(field) + " contains a character outside ISO-8859-1.");
    }
    output.push_back(static_cast<char>(*codePoint));
  }
  return output;
}

} // namespace nitronfc::core
