package androidx.lifecycle

import com.margelo.nitroui.runtime.NitroActivity

open class ViewModel
class ViewModelStore { val models = mutableMapOf<Class<*>, ViewModel>() }
class ViewModelProvider(private val activity: NitroActivity) {
  @Suppress("UNCHECKED_CAST")
  operator fun <T : ViewModel> get(type: Class<T>): T =
    activity.viewModels.models.getOrPut(type) { type.getDeclaredConstructor().newInstance() } as T
}
