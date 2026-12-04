#pragma once

#include <cstdint>

namespace nitronfc::core {

/// The 3-bit Type Name Format values of the NFC Forum NDEF spec.
namespace NdefTnf {
  inline constexpr uint8_t kEmpty = 0;
  inline constexpr uint8_t kWellKnown = 1;
  inline constexpr uint8_t kMimeMedia = 2;
  inline constexpr uint8_t kAbsoluteUri = 3;
  inline constexpr uint8_t kExternal = 4;
  inline constexpr uint8_t kUnknown = 5;
  inline constexpr uint8_t kUnchanged = 6;
  inline constexpr uint8_t kReserved = 7;
} // namespace NdefTnf

} // namespace nitronfc::core
