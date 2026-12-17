package androidx.lifecycle

interface LifecycleOwner
interface DefaultLifecycleObserver {
  fun onResume(owner: LifecycleOwner)
  fun onPause(owner: LifecycleOwner)
}
class Lifecycle {
  enum class State {
    RESUMED;
    fun isAtLeast(other: State) = this >= other
  }
  val currentState = State.RESUMED
  fun addObserver(observer: DefaultLifecycleObserver) {}
  fun removeObserver(observer: DefaultLifecycleObserver) {}
}
