/** The Scan tab's stack: the scanner, the tag it found, and the reader options sheet. */
export type ScanRoutes = {
  Scan: undefined
  TagInspector: undefined
  ReaderOptions: undefined
}

export type TabRoutes = {
  /** `screen` opens a route of the Scan stack, such as the reader options from another tab. */
  ScanTab: { screen: keyof ScanRoutes } | undefined
  Write: undefined
  Lab: undefined
  Activity: undefined
}
