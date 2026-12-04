package com.margelo.nitro.nitronfc

import android.content.Intent
import androidx.annotation.Keep
import androidx.core.util.Consumer
import androidx.lifecycle.ViewModelProvider
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer

/**
 * Captures NFC intents for [BackgroundNdefDispatcher]: the launch intent of each new Activity, and
 * the intents a running `singleTask` Activity receives. Registered through `nitroUI.android.activityInitializer`
 * in the module's `package.json`, and called on the main thread before JavaScript starts.
 */
@Keep
@DoNotStrip
object NitroNfcActivityInitializer : NitroActivityInitializer {
  private val newIntentListener = Consumer<Intent> { intent -> BackgroundNdefDispatcher.handleNewIntent(intent) }

  override fun onCreate(activity: NitroActivity) {
    val launchState = ViewModelProvider(activity)[NfcLaunchState::class.java]
    if (!launchState.isLaunchIntentHandled) {
      launchState.isLaunchIntentHandled = true
      BackgroundNdefDispatcher.handleLaunchIntent(activity.intent)
    }
    activity.addOnNewIntentListener(newIntentListener)
  }
}
