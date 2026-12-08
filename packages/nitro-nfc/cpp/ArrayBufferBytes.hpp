#pragma once

#include "core/Bytes.hpp"

#include <NitroModules/ArrayBuffer.hpp>

namespace margelo::nitro::nitronfc {

/// Copies between Nitro `ArrayBuffer`s and the core's byte vectors.
class ArrayBufferBytes final {
public:
  /// Copies the buffer's bytes. JavaScript-owned buffers must be read on the calling thread.
  static ::nitronfc::core::Bytes toBytes(const ArrayBuffer& buffer);
  /// Moves the bytes into a new native-owned buffer.
  static ArrayBuffer fromBytes(::nitronfc::core::Bytes&& bytes);
};

} // namespace margelo::nitro::nitronfc
