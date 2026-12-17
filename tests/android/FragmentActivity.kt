package androidx.fragment.app

class FragmentActivity : android.app.Activity(), androidx.lifecycle.LifecycleOwner {
  val lifecycle = androidx.lifecycle.Lifecycle()
}
