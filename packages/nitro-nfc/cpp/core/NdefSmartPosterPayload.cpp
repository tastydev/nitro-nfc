#include "NdefSmartPosterPayload.hpp"

#include "NdefMessageDecoder.hpp"
#include "NdefMessageEncoder.hpp"
#include "NdefTextPayload.hpp"
#include "NdefTnf.hpp"
#include "NdefUriPayload.hpp"
#include "Utf8.hpp"

#include <stdexcept>
#include <utility>
#include <vector>

namespace nitronfc::core {

namespace {
  constexpr uint8_t kMaxAction = 2;

  NdefRawRecord makeWellKnown(const char* type, Bytes payload) {
    NdefRawRecord record;
    record.tnf = NdefTnf::kWellKnown;
    record.type = type;
    record.payload = std::move(payload);
    return record;
  }
} // namespace

Bytes NdefSmartPosterPayload::encode(const NdefSmartPosterContent& poster) {
  std::vector<NdefRawRecord> records;
  records.push_back(makeWellKnown("U", NdefUriPayload::encode(poster.uri)));
  for (const NdefTextContent& title : poster.titles) {
    records.push_back(makeWellKnown("T", NdefTextPayload::encode(title.text, title.languageCode)));
  }
  if (poster.action.has_value()) {
    records.push_back(makeWellKnown("act", Bytes{*poster.action}));
  }
  if (poster.size.has_value()) {
    const uint32_t size = *poster.size;
    Bytes sizePayload{static_cast<uint8_t>((size >> 24) & 0xFF), static_cast<uint8_t>((size >> 16) & 0xFF),
                      static_cast<uint8_t>((size >> 8) & 0xFF), static_cast<uint8_t>(size & 0xFF)};
    records.push_back(makeWellKnown("s", std::move(sizePayload)));
  }
  if (poster.mimeType.has_value()) {
    records.push_back(makeWellKnown("t", Bytes(poster.mimeType->begin(), poster.mimeType->end())));
  }
  return NdefMessageEncoder::encode(records);
}

std::optional<NdefSmartPosterContent> NdefSmartPosterPayload::decode(const Bytes& payload) {
  std::vector<NdefRawRecord> records;
  try {
    records = NdefMessageDecoder::decode(payload.data(), payload.size());
  } catch (const std::invalid_argument&) {
    return std::nullopt;
  }
  NdefSmartPosterContent poster;
  bool hasUri = false;
  for (const NdefRawRecord& record : records) {
    if (record.tnf != NdefTnf::kWellKnown) continue;
    if (record.type == "U" && !hasUri) {
      std::optional<std::string> uri = NdefUriPayload::decode(record.payload);
      if (uri.has_value()) {
        poster.uri = std::move(*uri);
        hasUri = true;
      }
    } else if (record.type == "T") {
      std::optional<NdefTextContent> title = NdefTextPayload::decode(record.payload);
      if (title.has_value()) poster.titles.push_back(std::move(*title));
    } else if (record.type == "act" && record.payload.size() == 1 && record.payload[0] <= kMaxAction) {
      poster.action = record.payload[0];
    } else if (record.type == "s" && record.payload.size() == 4) {
      const Bytes& size = record.payload;
      poster.size = (static_cast<uint32_t>(size[0]) << 24) | (static_cast<uint32_t>(size[1]) << 16) |
                    (static_cast<uint32_t>(size[2]) << 8) | static_cast<uint32_t>(size[3]);
    } else if (record.type == "t") {
      poster.mimeType = Utf8::sanitize(record.payload.data(), record.payload.size());
    }
  }
  if (!hasUri) return std::nullopt;
  return poster;
}

} // namespace nitronfc::core
