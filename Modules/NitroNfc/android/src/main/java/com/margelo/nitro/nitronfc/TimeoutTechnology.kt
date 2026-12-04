package com.margelo.nitro.nitronfc

/**
 * Reads and sets the transceive timeout of the Android technologies that have one (IsoDep, NfcA,
 * NfcF, MifareClassic, MifareUltralight). They share no interface, so each handle passes accessors.
 */
internal class TimeoutTechnology(
  private val read: () -> Int,
  private val write: (Int) -> Unit,
) {
  fun get(): Int {
    return read()
  }

  fun set(timeoutMs: Int) {
    write(timeoutMs)
  }
}
