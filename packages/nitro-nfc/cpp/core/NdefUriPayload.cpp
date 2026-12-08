#include "NdefUriPayload.hpp"

#include "NdefUriPrefixes.hpp"
#include "NfcErrors.hpp"
#include "Utf8.hpp"

#include <cstddef>
#include <cstdint>
#include <string_view>

namespace nitronfc::core {

Bytes NdefUriPayload::encode(const std::string& uri) {
  if (uri.empty()) {
    throwInvalidArgument("A URI record needs a non-empty URI.");
  }
  const std::string_view value(uri);
  size_t bestCode = 0;
  size_t bestLength = 0;
  for (size_t code = 1; code < kNdefUriPrefixes.size(); code++) {
    const std::string_view prefix = kNdefUriPrefixes[code];
    if (prefix.size() > bestLength && value.starts_with(prefix)) {
      bestCode = code;
      bestLength = prefix.size();
    }
  }
  Bytes payload;
  payload.reserve(1 + uri.size() - bestLength);
  payload.push_back(static_cast<uint8_t>(bestCode));
  payload.insert(payload.end(), uri.begin() + static_cast<std::ptrdiff_t>(bestLength), uri.end());
  return payload;
}

std::optional<std::string> NdefUriPayload::decode(const Bytes& payload) {
  if (payload.empty()) return std::nullopt;
  const uint8_t code = payload[0];
  if (code >= kNdefUriPrefixes.size()) return std::nullopt;
  std::string uri(kNdefUriPrefixes[code]);
  uri += Utf8::sanitize(payload.data() + 1, payload.size() - 1);
  return uri;
}

} // namespace nitronfc::core
