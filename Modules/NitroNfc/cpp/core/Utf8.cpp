#include "Utf8.hpp"

namespace nitronfc::core {

namespace {
  constexpr char32_t kReplacementCharacter = 0xFFFD;

  bool isContinuation(uint8_t byte) {
    return (byte & 0xC0) == 0x80;
  }
} // namespace

std::optional<char32_t> Utf8::decode(const uint8_t* data, size_t size, size_t& position) {
  const uint8_t lead = data[position];
  size_t length;
  char32_t codePoint;
  char32_t minimum;
  if (lead < 0x80) {
    position += 1;
    return lead;
  } else if ((lead & 0xE0) == 0xC0) {
    length = 2;
    codePoint = lead & 0x1F;
    minimum = 0x80;
  } else if ((lead & 0xF0) == 0xE0) {
    length = 3;
    codePoint = lead & 0x0F;
    minimum = 0x800;
  } else if ((lead & 0xF8) == 0xF0) {
    length = 4;
    codePoint = lead & 0x07;
    minimum = 0x10000;
  } else {
    position += 1;
    return std::nullopt;
  }
  if (position + length > size) {
    position += 1;
    return std::nullopt;
  }
  for (size_t offset = 1; offset < length; offset++) {
    const uint8_t byte = data[position + offset];
    if (!isContinuation(byte)) {
      position += 1;
      return std::nullopt;
    }
    codePoint = (codePoint << 6) | (byte & 0x3F);
  }
  const bool isSurrogate = codePoint >= 0xD800 && codePoint <= 0xDFFF;
  if (codePoint < minimum || codePoint > 0x10FFFF || isSurrogate) {
    position += 1;
    return std::nullopt;
  }
  position += length;
  return codePoint;
}

void Utf8::append(std::string& output, char32_t codePoint) {
  if (codePoint < 0x80) {
    output.push_back(static_cast<char>(codePoint));
  } else if (codePoint < 0x800) {
    output.push_back(static_cast<char>(0xC0 | (codePoint >> 6)));
    output.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
  } else if (codePoint < 0x10000) {
    output.push_back(static_cast<char>(0xE0 | (codePoint >> 12)));
    output.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
    output.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
  } else {
    output.push_back(static_cast<char>(0xF0 | (codePoint >> 18)));
    output.push_back(static_cast<char>(0x80 | ((codePoint >> 12) & 0x3F)));
    output.push_back(static_cast<char>(0x80 | ((codePoint >> 6) & 0x3F)));
    output.push_back(static_cast<char>(0x80 | (codePoint & 0x3F)));
  }
}

std::string Utf8::sanitize(const uint8_t* data, size_t size) {
  std::string output;
  output.reserve(size);
  size_t position = 0;
  while (position < size) {
    const std::optional<char32_t> codePoint = decode(data, size, position);
    append(output, codePoint.value_or(kReplacementCharacter));
  }
  return output;
}

std::string Utf8::fromUtf16(const uint8_t* data, size_t size, bool bigEndian) {
  size_t position = 0;
  if (size >= 2) {
    if (data[0] == 0xFE && data[1] == 0xFF) {
      bigEndian = true;
      position = 2;
    } else if (data[0] == 0xFF && data[1] == 0xFE) {
      bigEndian = false;
      position = 2;
    }
  }
  auto readUnit = [&](size_t offset) -> char32_t {
    if (bigEndian) return static_cast<char32_t>((data[offset] << 8) | data[offset + 1]);
    return static_cast<char32_t>((data[offset + 1] << 8) | data[offset]);
  };
  std::string output;
  output.reserve(size);
  while (position + 1 < size) {
    const char32_t unit = readUnit(position);
    position += 2;
    if (unit >= 0xD800 && unit <= 0xDBFF) {
      if (position + 1 < size) {
        const char32_t low = readUnit(position);
        if (low >= 0xDC00 && low <= 0xDFFF) {
          position += 2;
          append(output, 0x10000 + ((unit - 0xD800) << 10) + (low - 0xDC00));
          continue;
        }
      }
      append(output, kReplacementCharacter);
    } else if (unit >= 0xDC00 && unit <= 0xDFFF) {
      append(output, kReplacementCharacter);
    } else {
      append(output, unit);
    }
  }
  if (position < size) {
    // A trailing odd byte cannot form a UTF-16 code unit.
    append(output, kReplacementCharacter);
  }
  return output;
}

} // namespace nitronfc::core
