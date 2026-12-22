package com.margelo.nitro.nitronfc

import androidx.lifecycle.ViewModel

/**
 * Survives Activity recreation, so the launch intent a recreated Activity carries again is handled
 * only once. It doesn't survive the process; [NitroNfcActivityInitializer] detects that replay.
 */
internal class NfcLaunchState : ViewModel() {
  var isLaunchIntentHandled = false
}
