#include "ArrayBufferBytes.hpp"

#include <utility>

namespace margelo::nitro::nitronfc {

::nitronfc::core::Bytes ArrayBufferBytes::toBytes(const ArrayBuffer& buffer) {
  const uint8_t* data = buffer.data();
  const size_t size = buffer.size();
  if (data == nullptr || size == 0) return {};
  return ::nitronfc::core::Bytes(data, data + size);
}

ArrayBuffer ArrayBufferBytes::fromBytes(::nitronfc::core::Bytes&& bytes) {
  if (bytes.empty()) return ArrayBuffer::empty();
  return ArrayBuffer::move(std::move(bytes));
}

} // namespace margelo::nitro::nitronfc
