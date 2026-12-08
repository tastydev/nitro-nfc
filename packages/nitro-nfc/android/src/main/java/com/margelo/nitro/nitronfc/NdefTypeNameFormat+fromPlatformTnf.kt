package com.margelo.nitro.nitronfc

/** Maps an Android record TNF. The reserved TNF 7 reads as unknown, like Android's own parser. */
internal fun NdefTypeNameFormat.Companion.fromPlatformTnf(tnf: Short): NdefTypeNameFormat {
  return NdefTypeNameFormat.entries.firstOrNull { it.value == tnf.toInt() } ?: NdefTypeNameFormat.UNKNOWN
}
