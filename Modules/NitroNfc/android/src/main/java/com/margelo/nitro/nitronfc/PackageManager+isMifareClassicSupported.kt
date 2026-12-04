package com.margelo.nitro.nitronfc

import android.content.pm.PackageManager

/** Whether the NFC controller reads MIFARE Classic, which Android reports as the `com.nxp.mifare` feature. */
internal fun PackageManager.isMifareClassicSupported(): Boolean {
  return hasSystemFeature("com.nxp.mifare")
}
