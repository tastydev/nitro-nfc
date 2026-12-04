#pragma once

#include <stdexcept>
#include <string>

namespace nitronfc::core {

/// Throws an `invalid-argument` error in the module's `[nitro-nfc:<code>]` message format.
[[noreturn]] inline void throwInvalidArgument(const std::string& message) {
  throw std::invalid_argument("[nitro-nfc:invalid-argument] " + message);
}

} // namespace nitronfc::core
