#include "HybridNdefCodec.hpp"

#include "ArrayBufferBytes.hpp"
#include "NdefRecordConversions.hpp"
#include "NdefSmartPosterConversions.hpp"
#include "core/NdefMessageDecoder.hpp"
#include "core/NdefMessageEncoder.hpp"
#include "core/NdefSmartPosterPayload.hpp"
#include "core/NdefTextPayload.hpp"
#include "core/NdefUriPayload.hpp"
#include "core/NfcErrors.hpp"

#include <algorithm>
#include <cctype>
#include <string_view>
#include <utility>
#include <vector>

namespace margelo::nitro::nitronfc {

namespace core = ::nitronfc::core;

namespace {
  constexpr std::string_view kWhitespace = " \t\r\n";

  NdefRecord makeRecord(NdefTypeNameFormat tnf, std::string type, core::Bytes payload) {
    return NdefRecord(tnf, std::move(type), ArrayBuffer::empty(), ArrayBufferBytes::fromBytes(std::move(payload)));
  }

  std::string trimmed(std::string_view value) {
    const size_t start = value.find_first_not_of(kWhitespace);
    if (start == std::string_view::npos) return "";
    const size_t end = value.find_last_not_of(kWhitespace);
    return std::string(value.substr(start, end - start + 1));
  }

  std::string lowercased(std::string value) {
    std::transform(value.begin(), value.end(), value.begin(), [](unsigned char character) { return static_cast<char>(std::tolower(character)); });
    return value;
  }

  void requireAscii(std::string_view value, std::string_view field) {
    for (const char character : value) {
      if (static_cast<unsigned char>(character) > 0x7F) {
        core::throwInvalidArgument(std::string(field) + " must be ASCII.");
      }
    }
  }

  bool isWellKnown(const NdefRecord& record, std::string_view type) {
    return record.tnf == NdefTypeNameFormat::WELLKNOWN && record.type == type;
  }
} // namespace

NdefRecord HybridNdefCodec::createEmptyRecord() {
  return NdefRecord(NdefTypeNameFormat::EMPTY, "", ArrayBuffer::empty(), ArrayBuffer::empty());
}

NdefRecord HybridNdefCodec::createTextRecord(const std::string& text, const std::string& languageCode) {
  return makeRecord(NdefTypeNameFormat::WELLKNOWN, "T", core::NdefTextPayload::encode(text, languageCode));
}

NdefRecord HybridNdefCodec::createUriRecord(const std::string& uri) {
  return makeRecord(NdefTypeNameFormat::WELLKNOWN, "U", core::NdefUriPayload::encode(uri));
}

NdefRecord HybridNdefCodec::createMimeRecord(const std::string& mimeType, const ArrayBuffer& data) {
  // Normalized like Android's Intent.normalizeMimeType: trimmed, lowercased, parameters removed.
  std::string normalized = trimmed(mimeType);
  const size_t parameters = normalized.find(';');
  if (parameters != std::string::npos) normalized = trimmed(std::string_view(normalized).substr(0, parameters));
  normalized = lowercased(std::move(normalized));
  requireAscii(normalized, "The MIME type");
  const size_t slash = normalized.find('/');
  if (slash == std::string::npos || slash == 0 || slash == normalized.size() - 1) {
    core::throwInvalidArgument("The MIME type must look like type/subtype.");
  }
  return makeRecord(NdefTypeNameFormat::MIMEMEDIA, std::move(normalized), ArrayBufferBytes::toBytes(data));
}

NdefRecord HybridNdefCodec::createExternalRecord(const std::string& domain, const std::string& type, const ArrayBuffer& data) {
  const std::string normalizedDomain = lowercased(trimmed(domain));
  const std::string normalizedType = lowercased(trimmed(type));
  if (normalizedDomain.empty() || normalizedType.empty()) {
    core::throwInvalidArgument("An external record needs a domain and a type.");
  }
  std::string externalType = normalizedDomain + ":" + normalizedType;
  requireAscii(externalType, "The external type");
  return makeRecord(NdefTypeNameFormat::EXTERNAL, std::move(externalType), ArrayBufferBytes::toBytes(data));
}

NdefRecord HybridNdefCodec::createAbsoluteUriRecord(const std::string& uri) {
  if (uri.empty()) core::throwInvalidArgument("An absolute URI record needs a non-empty URI.");
  requireAscii(uri, "The absolute URI");
  return makeRecord(NdefTypeNameFormat::ABSOLUTEURI, uri, {});
}

NdefRecord HybridNdefCodec::createAndroidApplicationRecord(const std::string& packageName) {
  if (packageName.empty()) core::throwInvalidArgument("An Android Application Record needs a package name.");
  return makeRecord(NdefTypeNameFormat::EXTERNAL, "android.com:pkg", core::Bytes(packageName.begin(), packageName.end()));
}

NdefRecord HybridNdefCodec::createSmartPosterRecord(const NdefSmartPoster& poster) {
  const core::NdefSmartPosterContent content = NdefSmartPosterConversions::toContent(poster);
  return makeRecord(NdefTypeNameFormat::WELLKNOWN, "Sp", core::NdefSmartPosterPayload::encode(content));
}

std::optional<NdefTextRecord> HybridNdefCodec::parseTextRecord(const NdefRecord& record) {
  if (!isWellKnown(record, "T")) return std::nullopt;
  std::optional<core::NdefTextContent> content = core::NdefTextPayload::decode(ArrayBufferBytes::toBytes(record.payload));
  if (!content.has_value()) return std::nullopt;
  return NdefTextRecord(std::move(content->text), std::move(content->languageCode));
}

std::optional<std::string> HybridNdefCodec::parseUriRecord(const NdefRecord& record) {
  if (isWellKnown(record, "U")) {
    return core::NdefUriPayload::decode(ArrayBufferBytes::toBytes(record.payload));
  }
  if (record.tnf == NdefTypeNameFormat::ABSOLUTEURI && !record.type.empty()) {
    return record.type;
  }
  return std::nullopt;
}

std::optional<NdefSmartPoster> HybridNdefCodec::parseSmartPosterRecord(const NdefRecord& record) {
  if (!isWellKnown(record, "Sp")) return std::nullopt;
  std::optional<core::NdefSmartPosterContent> content = core::NdefSmartPosterPayload::decode(ArrayBufferBytes::toBytes(record.payload));
  if (!content.has_value()) return std::nullopt;
  return NdefSmartPosterConversions::fromContent(std::move(*content));
}

ArrayBuffer HybridNdefCodec::encodeMessage(const NdefMessage& message) {
  std::vector<core::NdefRawRecord> records;
  records.reserve(message.records.size());
  for (const NdefRecord& record : message.records) {
    records.push_back(NdefRecordConversions::toRaw(record));
  }
  return ArrayBufferBytes::fromBytes(core::NdefMessageEncoder::encode(records));
}

NdefMessage HybridNdefCodec::decodeMessage(const ArrayBuffer& bytes) {
  std::vector<core::NdefRawRecord> raw = core::NdefMessageDecoder::decode(bytes.data(), bytes.size());
  std::vector<NdefRecord> records;
  records.reserve(raw.size());
  for (core::NdefRawRecord& record : raw) {
    records.push_back(NdefRecordConversions::fromRaw(std::move(record)));
  }
  return NdefMessage(std::move(records));
}

} // namespace margelo::nitro::nitronfc
