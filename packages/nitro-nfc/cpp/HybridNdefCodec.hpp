#pragma once

#include <NitroNfc/HybridNdefCodecSpec.hpp>

#include <optional>
#include <string>

namespace margelo::nitro::nitronfc {

/// The shared C++ implementation of `NdefCodec`. Every member is static and synchronous.
class HybridNdefCodec final : public HybridNdefCodecSpec {
public:
  HybridNdefCodec() = default;

public:
  static NdefRecord createEmptyRecord();
  static NdefRecord createTextRecord(const std::string& text, const std::string& languageCode);
  static NdefRecord createUriRecord(const std::string& uri);
  static NdefRecord createMimeRecord(const std::string& mimeType, const ArrayBuffer& data);
  static NdefRecord createExternalRecord(const std::string& domain, const std::string& type, const ArrayBuffer& data);
  static NdefRecord createAbsoluteUriRecord(const std::string& uri);
  static NdefRecord createAndroidApplicationRecord(const std::string& packageName);
  static NdefRecord createSmartPosterRecord(const NdefSmartPoster& poster);
  static std::optional<NdefTextRecord> parseTextRecord(const NdefRecord& record);
  static std::optional<std::string> parseUriRecord(const NdefRecord& record);
  static std::optional<NdefSmartPoster> parseSmartPosterRecord(const NdefRecord& record);
  static ArrayBuffer encodeMessage(const NdefMessage& message);
  static NdefMessage decodeMessage(const ArrayBuffer& bytes);
};

} // namespace margelo::nitro::nitronfc
