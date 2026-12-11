#pragma once

#include "Bytes.hpp"
#include "NdefRawRecord.hpp"

#include <vector>

namespace nitronfc::core {

/// Encodes NDEF records into message bytes, with the NFC Forum header flags (MB, ME, SR, IL).
/// Records are never chunked.
class NdefMessageEncoder final {
public:
  /// Encodes the records. Throws `invalid-argument` for an empty message or a record whose
  /// fields break its TNF's rules, matching Android's `NdefRecord` validation.
  static Bytes encode(const std::vector<NdefRawRecord>& records);

  /// Throws `invalid-argument` when the record's fields break its TNF's rules. The decoder applies
  /// it too, so whatever decodes also encodes.
  static void validate(const NdefRawRecord& record);
};

} // namespace nitronfc::core
