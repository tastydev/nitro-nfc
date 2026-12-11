#include "NdefMessageDecoder.hpp"

#include "NdefMessageEncoder.hpp"
#include "NdefTnf.hpp"
#include "NfcErrors.hpp"

#include <string>
#include <utility>

namespace nitronfc::core {

namespace {
  constexpr uint8_t kFlagMessageBegin = 0x80;
  constexpr uint8_t kFlagMessageEnd = 0x40;
  constexpr uint8_t kFlagChunk = 0x20;
  constexpr uint8_t kFlagShortRecord = 0x10;
  constexpr uint8_t kFlagIdLength = 0x08;

  [[noreturn]] void throwMalformed(const std::string& reason) {
    throwInvalidArgument("Malformed NDEF message: " + reason);
  }

  /// Reads sequential fields with bounds checks.
  class Reader {
  public:
    Reader(const uint8_t* data, size_t size): _data(data), _size(size) {}

    bool isAtEnd() const {
      return _position >= _size;
    }

    uint8_t readByte() {
      require(1);
      return _data[_position++];
    }

    uint32_t readUInt32() {
      require(4);
      const uint32_t value = (static_cast<uint32_t>(_data[_position]) << 24) | (static_cast<uint32_t>(_data[_position + 1]) << 16) |
                             (static_cast<uint32_t>(_data[_position + 2]) << 8) | static_cast<uint32_t>(_data[_position + 3]);
      _position += 4;
      return value;
    }

    const uint8_t* readBytes(size_t count) {
      require(count);
      const uint8_t* start = _data + _position;
      _position += count;
      return start;
    }

  private:
    void require(size_t count) const {
      if (count > _size - _position) {
        throwMalformed("it ends in the middle of a record.");
      }
    }

    const uint8_t* _data;
    size_t _size;
    size_t _position = 0;
  };
} // namespace

std::vector<NdefRawRecord> NdefMessageDecoder::decode(const uint8_t* data, size_t size) {
  if (size == 0) {
    throwMalformed("it is empty.");
  }
  Reader reader(data, size);
  std::vector<NdefRawRecord> records;
  NdefRawRecord chunked;
  bool isInChunk = false;
  bool isFirst = true;
  while (true) {
    const uint8_t header = reader.readByte();
    const uint8_t tnf = header & 0x07;
    const bool isMessageBegin = (header & kFlagMessageBegin) != 0;
    const bool isMessageEnd = (header & kFlagMessageEnd) != 0;
    const bool isChunk = (header & kFlagChunk) != 0;
    if (isFirst && !isMessageBegin) throwMalformed("the first record lacks the MB flag.");
    if (!isFirst && isMessageBegin) throwMalformed("a later record has the MB flag.");

    const uint8_t typeLength = reader.readByte();
    const uint32_t payloadLength = (header & kFlagShortRecord) != 0 ? reader.readByte() : reader.readUInt32();
    const uint8_t idLength = (header & kFlagIdLength) != 0 ? reader.readByte() : 0;
    const uint8_t* type = reader.readBytes(typeLength);
    const uint8_t* id = reader.readBytes(idLength);
    const uint8_t* payload = reader.readBytes(payloadLength);

    if (isInChunk) {
      if (tnf != NdefTnf::kUnchanged || typeLength != 0 || idLength != 0) {
        throwMalformed("a chunk continuation must have TNF Unchanged and no type or id.");
      }
      chunked.payload.insert(chunked.payload.end(), payload, payload + payloadLength);
      if (!isChunk) {
        NdefMessageEncoder::validate(chunked);
        records.push_back(std::move(chunked));
        chunked = NdefRawRecord();
        isInChunk = false;
      }
    } else {
      if (tnf == NdefTnf::kUnchanged) throwMalformed("TNF Unchanged appears outside a chunked record.");
      NdefRawRecord record;
      // Android also reads the reserved TNF 7 as unknown.
      record.tnf = tnf == NdefTnf::kReserved ? NdefTnf::kUnknown : tnf;
      record.type.assign(reinterpret_cast<const char*>(type), typeLength);
      record.id.assign(id, id + idLength);
      record.payload.assign(payload, payload + payloadLength);
      if (isChunk) {
        chunked = std::move(record);
        isInChunk = true;
      } else {
        NdefMessageEncoder::validate(record);
        records.push_back(std::move(record));
      }
    }
    isFirst = false;

    if (isMessageEnd) {
      if (isInChunk) throwMalformed("it ends inside a chunked record.");
      // Android's NdefMessage rejects trailing bytes too.
      if (!reader.isAtEnd()) throwMalformed("bytes follow the record with the ME flag.");
      return records;
    }
    if (reader.isAtEnd()) throwMalformed("the last record lacks the ME flag.");
  }
}

} // namespace nitronfc::core
