#include "NdefTextPayload.hpp"

#include "NfcErrors.hpp"
#include "Utf8.hpp"

#include <cstdint>

namespace nitronfc::core {

namespace {
  constexpr uint8_t kStatusUtf16 = 0x80;
  constexpr uint8_t kLanguageLengthMask = 0x3F;
  constexpr size_t kMaxLanguageLength = 63;

  bool isAscii(const uint8_t* data, size_t size) {
    for (size_t index = 0; index < size; index++) {
      if (data[index] > 0x7F) return false;
    }
    return true;
  }
} // namespace

Bytes NdefTextPayload::encode(const std::string& text, const std::string& languageCode) {
  const auto* language = reinterpret_cast<const uint8_t*>(languageCode.data());
  if (languageCode.size() > kMaxLanguageLength) {
    throwInvalidArgument("A text record language code must be at most 63 bytes.");
  }
  if (!isAscii(language, languageCode.size())) {
    throwInvalidArgument("A text record language code must be ASCII.");
  }
  Bytes payload;
  payload.reserve(1 + languageCode.size() + text.size());
  // Bit 7 clear selects UTF-8; bits 0-5 hold the language code length.
  payload.push_back(static_cast<uint8_t>(languageCode.size()));
  payload.insert(payload.end(), languageCode.begin(), languageCode.end());
  payload.insert(payload.end(), text.begin(), text.end());
  return payload;
}

std::optional<NdefTextContent> NdefTextPayload::decode(const Bytes& payload) {
  if (payload.empty()) return std::nullopt;
  const uint8_t status = payload[0];
  const size_t languageLength = status & kLanguageLengthMask;
  if (1 + languageLength > payload.size()) return std::nullopt;
  const uint8_t* language = payload.data() + 1;
  if (!isAscii(language, languageLength)) return std::nullopt;
  const uint8_t* text = language + languageLength;
  const size_t textLength = payload.size() - 1 - languageLength;
  NdefTextContent content;
  content.languageCode.assign(reinterpret_cast<const char*>(language), languageLength);
  if ((status & kStatusUtf16) != 0) {
    // The NFC Forum Text RTD reads UTF-16 without a byte order mark as big-endian.
    content.text = Utf8::fromUtf16(text, textLength, true);
  } else {
    content.text = Utf8::sanitize(text, textLength);
  }
  return content;
}

} // namespace nitronfc::core
