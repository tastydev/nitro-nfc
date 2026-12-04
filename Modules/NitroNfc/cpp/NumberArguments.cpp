#include "NumberArguments.hpp"

#include "core/NfcErrors.hpp"

#include <cmath>
#include <string>

namespace margelo::nitro::nitronfc {

namespace {
  void requireIntegerInRange(double value, double minimum, double maximum, std::string_view name) {
    if (!std::isfinite(value) || std::trunc(value) != value || value < minimum || value > maximum) {
      ::nitronfc::core::throwInvalidArgument(std::string(name) + " must be an integer from " + std::to_string(static_cast<long long>(minimum)) +
                                           " to " + std::to_string(static_cast<long long>(maximum)) + ".");
    }
  }
} // namespace

uint8_t NumberArguments::toByte(double value, std::string_view name) {
  requireIntegerInRange(value, 0, 255, name);
  return static_cast<uint8_t>(value);
}

int32_t NumberArguments::toInt32(double value, std::string_view name) {
  requireIntegerInRange(value, -2147483648.0, 2147483647.0, name);
  return static_cast<int32_t>(value);
}

uint32_t NumberArguments::toUInt32(double value, std::string_view name) {
  requireIntegerInRange(value, 0, 4294967295.0, name);
  return static_cast<uint32_t>(value);
}

} // namespace margelo::nitro::nitronfc
