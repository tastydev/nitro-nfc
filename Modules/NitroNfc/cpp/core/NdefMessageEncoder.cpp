#include "NdefMessageEncoder.hpp"

#include "NdefTnf.hpp"
#include "NfcErrors.hpp"

#include <cstdint>
#include <limits>
#include <string>

namespace nitronfc::core {

namespace {
  constexpr uint8_t kFlagMessageBegin = 0x80;
  constexpr uint8_t kFlagMessageEnd = 0x40;
  constexpr uint8_t kFlagShortRecord = 0x10;
  constexpr uint8_t kFlagIdLength = 0x08;
  constexpr size_t kMaxShortPayload = 255;
  constexpr size_t kMaxFieldLength = 255;
} // namespace

void NdefMessageEncoder::validate(const NdefRawRecord& record) {
  switch (record.tnf) {
    case NdefTnf::kEmpty:
      if (!record.type.empty() || !record.id.empty() || !record.payload.empty()) {
        throwInvalidArgument("An empty record must have no type, id or payload.");
      }
      break;
    case NdefTnf::kUnknown:
    case NdefTnf::kReserved:
      if (!record.type.empty()) {
        throwInvalidArgument("An unknown record must have no type.");
      }
      break;
    case NdefTnf::kUnchanged:
      throwInvalidArgument("TNF Unchanged is only valid inside chunked records.");
    default:
      break;
  }
  if (record.type.size() > kMaxFieldLength) {
    throwInvalidArgument("A record type must be at most 255 bytes.");
  }
  if (record.id.size() > kMaxFieldLength) {
    throwInvalidArgument("A record id must be at most 255 bytes.");
  }
  if (record.payload.size() > std::numeric_limits<uint32_t>::max()) {
    throwInvalidArgument("A record payload must be smaller than 4 GiB.");
  }
}

Bytes NdefMessageEncoder::encode(const std::vector<NdefRawRecord>& records) {
  if (records.empty()) {
    throwInvalidArgument("An NDEF message needs at least one record.");
  }
  Bytes output;
  for (size_t index = 0; index < records.size(); index++) {
    const NdefRawRecord& record = records[index];
    validate(record);
    const bool isShort = record.payload.size() <= kMaxShortPayload;
    const bool hasId = !record.id.empty();
    uint8_t header = record.tnf & 0x07;
    if (index == 0) header |= kFlagMessageBegin;
    if (index == records.size() - 1) header |= kFlagMessageEnd;
    if (isShort) header |= kFlagShortRecord;
    if (hasId) header |= kFlagIdLength;
    output.push_back(header);
    output.push_back(static_cast<uint8_t>(record.type.size()));
    if (isShort) {
      output.push_back(static_cast<uint8_t>(record.payload.size()));
    } else {
      const auto length = static_cast<uint32_t>(record.payload.size());
      output.push_back(static_cast<uint8_t>((length >> 24) & 0xFF));
      output.push_back(static_cast<uint8_t>((length >> 16) & 0xFF));
      output.push_back(static_cast<uint8_t>((length >> 8) & 0xFF));
      output.push_back(static_cast<uint8_t>(length & 0xFF));
    }
    if (hasId) {
      output.push_back(static_cast<uint8_t>(record.id.size()));
    }
    output.insert(output.end(), record.type.begin(), record.type.end());
    output.insert(output.end(), record.id.begin(), record.id.end());
    output.insert(output.end(), record.payload.begin(), record.payload.end());
  }
  return output;
}

} // namespace nitronfc::core
