package androidx.fragment.app

import android.content.Intent

open class FragmentActivity(intent: Intent = Intent()) : android.app.Activity(intent), androidx.lifecycle.LifecycleOwner {
  val lifecycle = androidx.lifecycle.Lifecycle()
}
