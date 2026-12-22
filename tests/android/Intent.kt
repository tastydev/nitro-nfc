package android.content

class Intent(val hasTag: Boolean = true, val flags: Int = 0) {
  companion object { const val FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY = 0x00100000 }
}
