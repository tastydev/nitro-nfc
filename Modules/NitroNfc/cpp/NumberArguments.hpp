#pragma once

#include <cstdint>
#include <string_view>

namespace margelo::nitro::nitronfc {

/// Validates JavaScript numbers that must be integers in a native range. Each function throws
/// `invalid-argument`, naming the argument, when the value is not such an integer.
class NumberArguments final {
public:
  /// An integer 0–255.
  static uint8_t toByte(double value, std::string_view name);
  /// An integer in the signed 32-bit range.
  static int32_t toInt32(double value, std::string_view name);
  /// An integer in the unsigned 32-bit range.
  static uint32_t toUInt32(double value, std::string_view name);
};

} // namespace margelo::nitro::nitronfc
