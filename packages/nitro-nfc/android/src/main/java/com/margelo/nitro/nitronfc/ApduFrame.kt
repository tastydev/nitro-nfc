package com.margelo.nitro.nitronfc

import java.io.ByteArrayOutputStream

/**
 * A validated ISO 7816-4 command APDU. [encode] picks the short form, or the extended form when the
 * data exceeds 255 bytes or Le exceeds 256.
 *
 * @param le The expected response length, 1–65536, or `null` for no Le field.
 */
internal class ApduFrame(
  val cla: Int,
  val ins: Int,
  val p1: Int,
  val p2: Int,
  val data: ByteArray?,
  val le: Int?,
) {
  private val dataLength: Int
    get() = data?.size ?: 0

  val isExtended: Boolean
    get() = dataLength > MAX_SHORT_DATA || (le ?: 0) > MAX_SHORT_LE

  fun withLe(le: Int): ApduFrame {
    return ApduFrame(cla, ins, p1, p2, data, le)
  }

  fun encode(): ByteArray {
    val output = ByteArrayOutputStream()
    output.write(cla)
    output.write(ins)
    output.write(p1)
    output.write(p2)
    val expected = le
    if (!isExtended) {
      if (dataLength > 0) {
        output.write(dataLength)
        output.write(data!!)
      }
      // Le 256 encodes as 0x00 in the short form.
      if (expected != null) output.write(if (expected == MAX_SHORT_LE) 0 else expected)
    } else {
      output.write(0)
      if (dataLength > 0) {
        output.write(dataLength shr 8)
        output.write(dataLength and 0xFF)
        output.write(data!!)
      }
      if (expected != null) {
        // Le 65536 encodes as 0x0000 in the extended form.
        val value = if (expected == MAX_EXTENDED_LE) 0 else expected
        output.write(value shr 8)
        output.write(value and 0xFF)
      }
    }
    return output.toByteArray()
  }

  companion object {
    const val MAX_SHORT_DATA = 255
    const val MAX_SHORT_LE = 256
    const val MAX_EXTENDED_DATA = 65535
    const val MAX_EXTENDED_LE = 65536
  }
}
