package android.os

class Bundle
object Looper { fun getMainLooper() = this }
class Handler(looper: Looper) { fun post(work: () -> Unit) = work() }
