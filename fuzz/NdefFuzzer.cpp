// libFuzzer harness for the shared C++ codecs in packages/nitro-nfc/cpp/core. Tag bytes reach these
// decoders through NdefCodec.decodeMessage and the record parsers, so every input must be handled
// without a sanitizer report and without any exception other than invalid-argument. Whatever decodes
// must also survive an encode and a second decode unchanged, since apps write decoded records back.
// Built and run by fuzz/run.sh. It lives outside packages/nitro-nfc/cpp because everything there ships
// and compiles into apps.
#include "Latin1.hpp"
#include "MifareAccessBits.hpp"
#include "MifareValueBlock.hpp"
#include "NdefMessageDecoder.hpp"
#include "NdefMessageEncoder.hpp"
#include "NdefSmartPosterPayload.hpp"
#include "NdefTextPayload.hpp"
#include "NdefUriPayload.hpp"
#include "Utf8.hpp"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>

namespace core = nitronfc::core;

namespace {
  /// Fails the run, like a sanitizer report, when a round trip changed a value.
  void check(bool condition) {
    if (!condition) std::abort();
  }

  bool isSameRecord(const core::NdefRawRecord& left, const core::NdefRawRecord& right) {
    return left.tnf == right.tnf && left.type == right.type && left.id == right.id && left.payload == right.payload;
  }

  bool isSameText(const core::NdefTextContent& left, const core::NdefTextContent& right) {
    return left.text == right.text && left.languageCode == right.languageCode;
  }

  bool isSamePoster(const core::NdefSmartPosterContent& left, const core::NdefSmartPosterContent& right) {
    return left.uri == right.uri &&
           std::equal(left.titles.begin(), left.titles.end(), right.titles.begin(), right.titles.end(), isSameText) &&
           left.action == right.action && left.size == right.size && left.mimeType == right.mimeType;
  }

  /// Encodes with `encode` and checks that decoding gives `decoded` back. Encoders reject some decoded
  /// values with invalid-argument, such as a URI record with an empty URI; those are skipped.
  template <typename Value, typename Encode, typename Decode, typename Equal>
  void checkRoundTrip(const Value& decoded, Encode encode, Decode decode, Equal isSame) {
    core::Bytes encoded;
    try {
      encoded = encode(decoded);
    } catch (const std::invalid_argument&) {
      return;
    }
    const std::optional<Value> again = decode(encoded);
    check(again.has_value() && isSame(*again, decoded));
  }

  void parseRecordPayload(const core::Bytes& payload) {
    if (const std::optional<core::NdefTextContent> text = core::NdefTextPayload::decode(payload)) {
      checkRoundTrip(
        *text, [](const core::NdefTextContent& value) { return core::NdefTextPayload::encode(value.text, value.languageCode); },
        core::NdefTextPayload::decode, isSameText);
    }
    if (const std::optional<std::string> uri = core::NdefUriPayload::decode(payload)) {
      checkRoundTrip(*uri, core::NdefUriPayload::encode, core::NdefUriPayload::decode,
                     [](const std::string& left, const std::string& right) { return left == right; });
    }
    if (const std::optional<core::NdefSmartPosterContent> poster = core::NdefSmartPosterPayload::decode(payload)) {
      checkRoundTrip(*poster, core::NdefSmartPosterPayload::encode, core::NdefSmartPosterPayload::decode, isSamePoster);
    }
  }
} // namespace

extern "C" int LLVMFuzzerTestOneInput(const uint8_t* data, size_t size) {
  // The text decoders, on the raw bytes.
  core::Utf8::sanitize(data, size);
  core::Utf8::fromUtf16(data, size, true);
  core::Utf8::fromUtf16(data, size, false);
  const std::string_view bytes(reinterpret_cast<const char*>(data), size);
  // Record types reach JavaScript as ISO-8859-1 text and must come back as the same bytes.
  check(core::Latin1::fromUtf8(core::Latin1::toUtf8(bytes), "The type") == bytes);
  try {
    core::Latin1::fromUtf8(bytes, "The input");
  } catch (const std::invalid_argument&) {
  }

  // The MIFARE Classic decoders read one 16-byte block; the access bits are its bytes 6-8. Both formats
  // store every bit twice, so whatever decodes must encode to the same bytes.
  if (size >= 16) {
    if (const std::optional<core::MifareValueBlock::Content> content = core::MifareValueBlock::decode(data)) {
      const std::array<uint8_t, 16> block = core::MifareValueBlock::encode(content->value, content->address);
      check(std::equal(block.begin(), block.end(), data));
    }
    if (const std::optional<std::array<uint8_t, 4>> conditions = core::MifareAccessBits::decode(data + 6)) {
      const std::array<uint8_t, 3> accessBits = core::MifareAccessBits::encode(*conditions);
      check(std::equal(accessBits.begin(), accessBits.end(), data + 6));
    }
  }

  std::vector<core::NdefRawRecord> records;
  try {
    records = core::NdefMessageDecoder::decode(data, size);
  } catch (const std::invalid_argument&) {
    return 0;
  }
  // Every payload goes through every parser, not only the record type it belongs to.
  for (const core::NdefRawRecord& record : records) {
    parseRecordPayload(record.payload);
  }

  // The decoder applies the encoder's record rules, so every decoded message must encode, and decode
  // to the same records again.
  core::Bytes encoded;
  try {
    encoded = core::NdefMessageEncoder::encode(records);
  } catch (const std::invalid_argument&) {
    check(false);
  }
  const std::vector<core::NdefRawRecord> again = core::NdefMessageDecoder::decode(encoded.data(), encoded.size());
  check(std::equal(again.begin(), again.end(), records.begin(), records.end(), isSameRecord));
  return 0;
}
