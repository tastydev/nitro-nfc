package com.margelo.nitro.nitronfc

import android.nfc.tech.NdefFormatable
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Promise

/** NDEF formatting through Android's `NdefFormatable`. */
@Keep
@DoNotStrip
class HybridNdefFormatable internal constructor(platform: NdefFormatable, connection: TagConnection) : HybridNdefFormatableSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NDEFFORMATABLE, connection)

  override val technology: NfcTechnology = NfcTechnology.NDEFFORMATABLE
  override val isConnected: Boolean
    get() = io.isConnected

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun format(message: NdefMessage): Promise<Unit> {
    val androidMessage = try {
      message.toAndroid()
    } catch (error: IllegalArgumentException) {
      return Promise.rejected(NfcException(NfcErrorCode.INVALID_ARGUMENT, error.message ?: "The NDEF message is invalid.", error))
    }
    return io.run("format") { it.format(androidMessage) }
  }

  override fun formatReadOnly(message: NdefMessage): Promise<Unit> {
    val androidMessage = try {
      message.toAndroid()
    } catch (error: IllegalArgumentException) {
      return Promise.rejected(NfcException(NfcErrorCode.INVALID_ARGUMENT, error.message ?: "The NDEF message is invalid.", error))
    }
    return io.run("formatReadOnly") { it.formatReadOnly(androidMessage) }
  }

  companion object : HybridNdefFormatableSpec.Companion
}
