#pragma once

#include <string>
#include <string_view>

namespace nitronfc::core {

/// Converts between raw NDEF type bytes and their ISO-8859-1 reading as UTF-8 text, so every
/// byte round-trips losslessly through JavaScript strings.
class Latin1 final {
public:
  /// Reads each byte as one ISO-8859-1 character and returns the text as UTF-8.
  static std::string toUtf8(std::string_view bytes);
  /// Converts UTF-8 text back to one byte per character. Throws `invalid-argument` for invalid
  /// UTF-8 or a character above U+00FF. `field` names the value in the error message.
  static std::string fromUtf8(std::string_view text, std::string_view field);
};

} // namespace nitronfc::core
