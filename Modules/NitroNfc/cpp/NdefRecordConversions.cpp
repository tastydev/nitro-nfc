#include "NdefRecordConversions.hpp"

#include "ArrayBufferBytes.hpp"
#include "core/Latin1.hpp"

#include <utility>

namespace margelo::nitro::nitronfc {

::nitronfc::core::NdefRawRecord NdefRecordConversions::toRaw(const NdefRecord& record) {
  ::nitronfc::core::NdefRawRecord raw;
  raw.tnf = static_cast<uint8_t>(record.tnf);
  raw.type = ::nitronfc::core::Latin1::fromUtf8(record.type, "The record type");
  raw.id = ArrayBufferBytes::toBytes(record.id);
  raw.payload = ArrayBufferBytes::toBytes(record.payload);
  return raw;
}

NdefRecord NdefRecordConversions::fromRaw(::nitronfc::core::NdefRawRecord&& record) {
  return NdefRecord(static_cast<NdefTypeNameFormat>(record.tnf), ::nitronfc::core::Latin1::toUtf8(record.type),
                    ArrayBufferBytes::fromBytes(std::move(record.id)), ArrayBufferBytes::fromBytes(std::move(record.payload)));
}

} // namespace margelo::nitro::nitronfc
