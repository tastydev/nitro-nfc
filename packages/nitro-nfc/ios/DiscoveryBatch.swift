/// CoreNFC suspends polling for an entire detection. Only resume after checking every candidate.
struct DiscoveryBatch {
  let requiredTechnology: NfcTechnology?
  private(set) var shouldRestart = true

  mutating func accept(_ technologies: [NfcTechnology]) -> Bool {
    if let requiredTechnology, !technologies.contains(requiredTechnology) { return false }
    shouldRestart = false
    return true
  }
}
