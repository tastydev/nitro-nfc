package android.app

import android.content.Intent
import android.os.Bundle

open class Activity(val intent: Intent = Intent()) {
  val nfcAdapter: android.nfc.NfcAdapter? = android.nfc.NfcAdapter()
  val isFinishing = false
  val isChangingConfigurations = false
  protected val lifecycleCallbacks = mutableListOf<Application.ActivityLifecycleCallbacks>()
  fun registerActivityLifecycleCallbacks(callback: Application.ActivityLifecycleCallbacks) { lifecycleCallbacks.add(callback) }
  fun unregisterActivityLifecycleCallbacks(callback: Application.ActivityLifecycleCallbacks) { lifecycleCallbacks.remove(callback) }
}

class Application {
  interface ActivityLifecycleCallbacks {
    fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {}
    fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?)
    fun onActivityStarted(activity: Activity)
    fun onActivityResumed(activity: Activity)
    fun onActivityPaused(activity: Activity)
    fun onActivityStopped(activity: Activity)
    fun onActivitySaveInstanceState(activity: Activity, outState: Bundle)
    fun onActivityDestroyed(activity: Activity)
  }
}
