#pragma once

#include "core/NdefSmartPosterContent.hpp"

#include <NitroNfc/NdefSmartPoster.hpp>

namespace margelo::nitro::nitronfc {

/// Converts between the JavaScript-facing `NdefSmartPoster` struct and the core's content.
class NdefSmartPosterConversions final {
public:
  /// Validates and copies a JavaScript Smart Poster. Throws `invalid-argument` for a size outside
  /// the unsigned 32-bit range.
  static ::nitronfc::core::NdefSmartPosterContent toContent(const NdefSmartPoster& poster);
  /// Moves decoded content into a JavaScript Smart Poster.
  static NdefSmartPoster fromContent(::nitronfc::core::NdefSmartPosterContent&& content);
};

} // namespace margelo::nitro::nitronfc
