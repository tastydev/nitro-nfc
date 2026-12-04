#pragma once

#include "core/NdefRawRecord.hpp"

#include <NitroNfc/NdefRecord.hpp>

namespace margelo::nitro::nitronfc {

/// Converts between the JavaScript-facing `NdefRecord` struct and the core's raw record. The type
/// string is ISO-8859-1 text on the JavaScript side and raw bytes in the core.
class NdefRecordConversions final {
public:
  /// Copies a JavaScript record into a raw record. Throws `invalid-argument` when the type has a
  /// character outside ISO-8859-1.
  static ::nitronfc::core::NdefRawRecord toRaw(const NdefRecord& record);
  /// Moves a raw record into a JavaScript record.
  static NdefRecord fromRaw(::nitronfc::core::NdefRawRecord&& record);
};

} // namespace margelo::nitro::nitronfc
