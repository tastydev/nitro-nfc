package com.margelo.nitro.nitronfc

import androidx.lifecycle.ViewModel

/**
 * Survives Activity recreation, so the launch intent a recreated Activity carries again is handled
 * only once.
 */
internal class NfcLaunchState : ViewModel() {
  var isLaunchIntentHandled = false
}
