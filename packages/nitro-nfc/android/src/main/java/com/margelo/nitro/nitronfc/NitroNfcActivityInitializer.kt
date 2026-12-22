package com.margelo.nitro.nitronfc

import android.app.Activity
import android.app.Application
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.annotation.Keep
import androidx.annotation.RequiresApi
import androidx.core.util.Consumer
import androidx.lifecycle.ViewModelProvider
import com.facebook.proguard.annotations.DoNotStrip
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer

/**
 * Captures NFC intents for [BackgroundNdefDispatcher]: the launch intent of each new Activity, and
 * the intents a running `singleTask` Activity receives. Registered through `nitroUI.android.activityInitializer`
 * in the module's `package.json`, and called on the main thread before JavaScript starts.
 *
 * Android replays the original launch intent when it recreates the app's task, for example from
 * Recents after the process died. The tag is long gone then, so a replayed intent is ignored, as
 * `NitroActivity` does for its scene's initial URLs.
 */
@Keep
@DoNotStrip
object NitroNfcActivityInitializer : NitroActivityInitializer {
  private val newIntentListener = Consumer<Intent> { intent -> BackgroundNdefDispatcher.handleNewIntent(intent) }

  override fun onCreate(activity: NitroActivity) {
    val launchState = ViewModelProvider(activity)[NfcLaunchState::class.java]
    if (!launchState.isLaunchIntentHandled) {
      launchState.isLaunchIntentHandled = true
      handleLaunchIntent(activity)
    }
    activity.addOnNewIntentListener(newIntentListener)
  }

  private fun handleLaunchIntent(activity: NitroActivity) {
    val intent = activity.intent
    val isFromHistory = intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    BackgroundNdefDispatcher.handleLaunchIntent(if (isFromHistory) null else intent)
    // Android 8 and 9 have no callback that sees the saved state, so there only the flag is checked.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      activity.registerActivityLifecycleCallbacks(RestoredLaunchCallbacks)
    }
  }
}

/**
 * Drops the launch event of an Activity that Android restored from saved state, whose intent doesn't
 * always carry `FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY`. `NitroActivity` hides the saved state from
 * `super.onCreate`, but this callback receives it. It runs right after `onCreate`, and JavaScript
 * starts only once the Activity is laid out.
 */
@RequiresApi(Build.VERSION_CODES.Q)
private object RestoredLaunchCallbacks : Application.ActivityLifecycleCallbacks {
  override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
    activity.unregisterActivityLifecycleCallbacks(this)
    if (savedInstanceState != null) BackgroundNdefDispatcher.clearLaunch()
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

  override fun onActivityStarted(activity: Activity) = Unit

  override fun onActivityResumed(activity: Activity) = Unit

  override fun onActivityPaused(activity: Activity) = Unit

  override fun onActivityStopped(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

  override fun onActivityDestroyed(activity: Activity) = Unit
}
