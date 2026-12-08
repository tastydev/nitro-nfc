package com.margelo.nitro.nitronfc

import android.content.Context
import android.nfc.NfcAdapter
import android.nfc.Tag
import android.nfc.tech.IsoDep
import android.nfc.tech.MifareClassic
import android.nfc.tech.MifareUltralight
import android.nfc.tech.Ndef
import android.nfc.tech.NdefFormatable
import android.nfc.tech.NfcA
import android.nfc.tech.NfcB
import android.nfc.tech.NfcBarcode
import android.nfc.tech.NfcF
import android.nfc.tech.NfcV
import android.os.Handler
import android.os.Looper
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.ArrayBuffer
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

/**
 * A discovered Android [Tag]. Technology handles are created on first access and cached, and they
 * share one [TagConnection], so connecting one closes the others.
 *
 * @param isOwnerActive Whether the discovering session is still active; I/O rejects once it is not.
 */
@Keep
@DoNotStrip
class HybridNfcTag internal constructor(
  private val tag: Tag,
  isOwnerActive: () -> Boolean,
) : HybridNfcTagSpec() {
  internal val connection = TagConnection(isOwnerActive)

  private val context: Context
    get() = AndroidHost.context.applicationContext

  override val id: ArrayBuffer = ArrayBuffer.copy(tag.id)
  override val technologies: Array<NfcTechnology> =
    tag.techList.mapNotNull { NfcTechnology.fromTechClassName(it) }.distinct().toTypedArray()

  private val ndef by lazy { Ndef.get(tag)?.let { HybridNdef(it, connection) } }
  private val ndefFormatable by lazy { NdefFormatable.get(tag)?.let { HybridNdefFormatable(it, connection) } }
  private val isoDep by lazy { IsoDep.get(tag)?.let { HybridIsoDep(it, NfcB.get(tag)?.applicationData, connection) } }
  private val nfcA by lazy { NfcA.get(tag)?.let { HybridNfcA(it, connection) } }
  private val nfcB by lazy { NfcB.get(tag)?.let { HybridNfcB(it, connection) } }
  private val nfcF by lazy { NfcF.get(tag)?.let { HybridNfcF(it, connection) } }
  private val nfcV by lazy { NfcV.get(tag)?.let { HybridNfcV(it, tag.id, connection) } }
  private val mifareClassic by lazy { createMifareClassic() }
  private val mifareUltralight by lazy { MifareUltralight.get(tag)?.let { HybridMifareUltralight(it, connection) } }
  private val nfcBarcode by lazy { NfcBarcode.get(tag)?.let { HybridNfcBarcode(it, connection) } }

  override fun getNdef(): HybridNdefSpec? = ndef

  override fun getNdefFormatable(): HybridNdefFormatableSpec? = ndefFormatable

  override fun getIsoDep(): HybridIsoDepSpec? = isoDep

  override fun getNfcA(): HybridNfcASpec? = nfcA

  override fun getNfcB(): HybridNfcBSpec? = nfcB

  override fun getNfcF(): HybridNfcFSpec? = nfcF

  override fun getNfcV(): HybridNfcVSpec? = nfcV

  override fun getMifareClassic(): HybridMifareClassicSpec? = mifareClassic

  override fun getMifareUltralight(): HybridMifareUltralightSpec? = mifareUltralight

  override fun getNfcBarcode(): HybridNfcBarcodeSpec? = nfcBarcode

  override fun ignoreUntilRemoved(debounceMs: Double, onRemoved: Callback<() -> Unit>): Boolean {
    val adapter = context.nfcAdapter ?: return false
    val debounce = NumberArguments.toInt(debounceMs, "debounceMs", 0, Int.MAX_VALUE)
    // Android holds the listener until the tag leaves, which can be after a reload closed this runtime.
    val generation = RuntimeResources.generation
    val listener = NfcAdapter.OnTagRemovedListener {
      if (RuntimeResources.generation == generation) onRemoved.callAndForget()
    }
    return adapter.ignore(tag, debounce, listener, Handler(Looper.getMainLooper()))
  }

  /** Closes this tag's connection on the I/O thread, when its session stops. */
  internal fun releaseConnection() {
    NfcIoExecutor.execute { connection.closeAll() }
  }

  private fun createMifareClassic(): HybridMifareClassic? {
    val classic = try {
      MifareClassic.get(tag)
    } catch (error: RuntimeException) {
      // Android throws for tags it enumerated as MIFARE Classic but cannot drive; treat them as without it.
      null
    }
    return classic?.let { HybridMifareClassic(it, connection) }
  }

  companion object : HybridNfcTagSpec.Companion
}
