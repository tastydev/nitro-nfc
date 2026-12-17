package com.margelo.nitro.renderer

import androidx.fragment.app.FragmentActivity

interface ActivityAttachment {
  fun onActivityAttached(activity: FragmentActivity)
  fun onActivityDetached()
}

object AndroidHost {
  val activity = FragmentActivity()
  fun register(attachment: ActivityAttachment) {}
  val context = this
  val applicationContext = this
  val nfcAdapter: AndroidHost? = this
  val isEnabled = true
}
