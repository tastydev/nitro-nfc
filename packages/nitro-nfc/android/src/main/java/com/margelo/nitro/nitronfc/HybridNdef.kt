package com.margelo.nitro.nitronfc

import android.nfc.tech.Ndef
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Promise

/** NDEF access through Android's `Ndef`. */
@Keep
@DoNotStrip
class HybridNdef internal constructor(platform: Ndef, connection: TagConnection) : HybridNdefSpec() {
  private val io = TechnologyIo(platform, NfcTechnology.NDEF, connection)

  override val technology: NfcTechnology = NfcTechnology.NDEF
  override val isConnected: Boolean
    get() = io.isConnected
  override val type: NdefTagType = NdefTagType.fromPlatformType(platform.type)
  override val maxSize: Double = platform.maxSize.toDouble()
  override val isWritable: Boolean = platform.isWritable
  override val canMakeReadOnly: Boolean by lazy { platform.canMakeReadOnly() }
  override val cachedMessage: NdefMessage? by lazy { platform.cachedNdefMessage?.toNitro() }

  override fun connect(): Promise<Unit> = io.connect()

  override fun close(): Promise<Unit> = io.close()

  override fun readMessage(): Promise<NdefMessage?> {
    return io.run("readMessage") { it.ndefMessage?.toNitro() }
  }

  override fun writeMessage(message: NdefMessage): Promise<Unit> {
    val androidMessage = try {
      message.toAndroid()
    } catch (error: IllegalArgumentException) {
      return Promise.rejected(NfcException(NfcErrorCode.INVALID_ARGUMENT, error.message ?: "The NDEF message is invalid.", error))
    }
    if (!isWritable) {
      return Promise.rejected(NfcException(NfcErrorCode.NOT_WRITABLE, "This tag is read-only."))
    }
    val size = androidMessage.byteArrayLength
    if (size > io.platform.maxSize) {
      return Promise.rejected(NfcException(NfcErrorCode.MESSAGE_TOO_LARGE, "The message needs $size bytes, but the tag holds ${io.platform.maxSize}."))
    }
    return io.run("writeMessage") { it.writeNdefMessage(androidMessage) }
  }

  override fun makeReadOnly(): Promise<Boolean> {
    return io.run("makeReadOnly") { it.makeReadOnly() }
  }

  companion object : HybridNdefSpec.Companion
}
