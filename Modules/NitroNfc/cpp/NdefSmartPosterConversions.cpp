#include "NdefSmartPosterConversions.hpp"

#include "NumberArguments.hpp"

#include <optional>
#include <utility>
#include <vector>

namespace margelo::nitro::nitronfc {

::nitronfc::core::NdefSmartPosterContent NdefSmartPosterConversions::toContent(const NdefSmartPoster& poster) {
  ::nitronfc::core::NdefSmartPosterContent content;
  content.uri = poster.uri;
  content.titles.reserve(poster.titles.size());
  for (const NdefTextRecord& title : poster.titles) {
    content.titles.push_back(::nitronfc::core::NdefTextContent{title.text, title.languageCode});
  }
  if (poster.action.has_value()) {
    content.action = static_cast<uint8_t>(*poster.action);
  }
  if (poster.size.has_value()) {
    content.size = NumberArguments::toUInt32(*poster.size, "The Smart Poster size");
  }
  content.mimeType = poster.mimeType;
  return content;
}

NdefSmartPoster NdefSmartPosterConversions::fromContent(::nitronfc::core::NdefSmartPosterContent&& content) {
  std::vector<NdefTextRecord> titles;
  titles.reserve(content.titles.size());
  for (::nitronfc::core::NdefTextContent& title : content.titles) {
    titles.emplace_back(std::move(title.text), std::move(title.languageCode));
  }
  std::optional<NdefSmartPosterAction> action;
  if (content.action.has_value()) {
    action = static_cast<NdefSmartPosterAction>(*content.action);
  }
  std::optional<double> size;
  if (content.size.has_value()) {
    size = static_cast<double>(*content.size);
  }
  return NdefSmartPoster(std::move(content.uri), std::move(titles), action, size, std::move(content.mimeType));
}

} // namespace margelo::nitro::nitronfc
