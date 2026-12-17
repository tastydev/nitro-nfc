package com.margelo.nitro.nitronfc

import android.nfc.tech.MifareUltralight
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Promise

/** MIFARE Ultralight and NTAG access through Android's `MifareUltralight`, with [UltralightCommands]. */
@Keep
@DoNotStrip
class HybridMifareUltralight internal constructor(platform: MifareUltralight, connection: TagConnection) : HybridMifareUltralightSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.MIFAREULTRALIGHT, connection, TimeoutTechnology({ platform.timeout }, { platform.timeout = it }))
  private val tagCommands = UltralightCommands(platform) { io.reconnect() }

  override val technology: NfcTechnology = NfcTechnology.MIFAREULTRALIGHT
  override val isConnected: Boolean
    get() = io.isConnected
  override val type: MifareUltralightType = MifareUltralightType.fromPlatformType(platform.type)
  override val maxTransceiveLength: Double by lazy { platform.maxTransceiveLength.toDouble() }
  override val timeout: Double
    get() = io.timeoutMs

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun setTimeout(timeoutMs: Double): Promise<Unit> = io.setTimeout(timeoutMs)

  override fun transceive(data: ArrayBuffer, timingId: String?): Promise<ArrayBuffer> {
    return io.transceive(data, timingId) { ultralight, frame -> ultralight.transceive(frame) }
  }

  override fun transceiveMany(commands: Array<ArrayBuffer>, timingId: String?): Promise<Array<ArrayBuffer>> {
    return io.transceiveMany(commands, timingId) { ultralight, frame -> ultralight.transceive(frame) }
  }

  override fun readPages(pageOffset: Double): Promise<ArrayBuffer> {
    return io.run("readPages") { ArrayBuffer.copy(it.readPages(NumberArguments.toByte(pageOffset, "The page offset"))) }
  }

  override fun writePage(page: Double, data: ArrayBuffer): Promise<Unit> {
    val bytes = data.toByteArray()
    return io.run("writePage") {
      NumberArguments.requireSize(bytes, MifareUltralight.PAGE_SIZE, "A page")
      it.writePage(NumberArguments.toByte(page, "The page"), bytes)
    }
  }

  override fun readPageRange(firstPage: Double, pageCount: Double): Promise<ArrayBuffer> {
    return io.run("readPageRange") {
      val first = NumberArguments.toByte(firstPage, "firstPage")
      val count = NumberArguments.toInt(pageCount, "pageCount", 0, MAX_PAGE + 1 - first)
      return@run ArrayBuffer.copy(tagCommands.readPageRange(first, count))
    }
  }

  override fun getVersion(): Promise<MifareUltralightVersion> {
    return io.run("getVersion") { MifareUltralightVersion.fromResponse(tagCommands.getVersion()) }
  }

  override fun authenticatePassword(password: ArrayBuffer): Promise<ArrayBuffer> {
    val bytes = password.toByteArray()
    return io.run("authenticatePassword") {
      NumberArguments.requireSize(bytes, PASSWORD_LENGTH, "The password")
      return@run ArrayBuffer.copy(tagCommands.authenticatePassword(bytes))
    }
  }

  override fun readSignature(): Promise<ArrayBuffer> {
    return io.run("readSignature") { ArrayBuffer.copy(tagCommands.readSignature()) }
  }

  companion object : HybridMifareUltralightSpec.Companion {
    private const val MAX_PAGE = 0xFF
    private const val PASSWORD_LENGTH = 4
  }
}
