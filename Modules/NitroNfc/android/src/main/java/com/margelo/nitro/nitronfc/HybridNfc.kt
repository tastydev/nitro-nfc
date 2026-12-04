package com.margelo.nitro.nitronfc

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitro.core.Callback
import com.margelo.nitro.renderer.AndroidHost

/** The `Nfc` root. Every member is static and lives in the companion. */
@Keep
@DoNotStrip
class HybridNfc : HybridNfcSpec() {
  companion object : HybridNfcSpec.Companion {
    private val context: Context
      get() = AndroidHost.context.applicationContext

    override val isSupported: Boolean by lazy { context.packageManager.hasSystemFeature(PackageManager.FEATURE_NFC) }

    override val isMifareClassicSupported: Boolean by lazy { context.packageManager.isMifareClassicSupported() }

    override fun isEnabled(): Boolean {
      return context.nfcAdapter?.isEnabled == true
    }

    override fun openSettings() {
      val activity = AndroidHost.activity
      try {
        activity.startActivity(Intent(Settings.ACTION_NFC_SETTINGS))
      } catch (error: ActivityNotFoundException) {
        // Some devices have no dedicated NFC screen.
        activity.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS))
      }
    }

    override fun addOnAdapterStateChangedListener(listener: Callback<(state: NfcAdapterState) -> Unit>): ListenerSubscription {
      return AdapterStateReceiver.addListener(listener)
    }

    override fun createReaderSession(options: NfcReaderSessionOptions): HybridNfcReaderSessionSpec {
      return HybridNfcReaderSession(options)
    }

    override fun getAntennaInfo(): NfcAntennaInfo? {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return null
      val info = context.nfcAdapter?.nfcAntennaInfo ?: return null
      return NfcAntennaInfo.fromPlatform(info)
    }

    override fun getLaunchMessage(): NdefMessage? {
      return BackgroundNdefDispatcher.getLaunchMessage()
    }

    override fun getLaunchTag(): HybridNfcTagSpec? {
      return BackgroundNdefDispatcher.getLaunchTag()
    }

    override fun clearLaunch() {
      BackgroundNdefDispatcher.clearLaunch()
    }

    override fun addOnBackgroundNdefListener(listener: Callback<(message: NdefMessage, tag: HybridNfcTagSpec?) -> Unit>): ListenerSubscription {
      return BackgroundNdefDispatcher.addListener(listener)
    }

    override fun addOnIoTimingListener(listener: Callback<(timing: NfcIoTiming) -> Unit>): ListenerSubscription {
      return IoTimingRecorder.addListener(listener)
    }
  }
}
