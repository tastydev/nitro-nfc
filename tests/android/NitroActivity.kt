package com.margelo.nitroui.runtime

import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.core.util.Consumer
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.ViewModelStore

interface NitroActivityInitializer { fun onCreate(activity: NitroActivity) }

/** Android keeps [viewModels] across a configuration change, but not across process death. */
class NitroActivity(intent: Intent, val viewModels: ViewModelStore = ViewModelStore()) : FragmentActivity(intent) {
  fun addOnNewIntentListener(listener: Consumer<Intent>) {}

  /** Runs the steps of `Activity.performCreate` in Android's order. Before API 29 there is no post-create callback. */
  fun performCreate(initializer: NitroActivityInitializer, savedInstanceState: Bundle?) {
    initializer.onCreate(this)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    for (callback in lifecycleCallbacks.toList()) callback.onActivityPostCreated(this, savedInstanceState)
    check(lifecycleCallbacks.isEmpty()) { "The callback must unregister itself" }
  }
}
