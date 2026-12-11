# Changelog

## [0.6.0](https://github.com/tastydev/nitro-nfc/compare/v0.1.0-beta.0...v0.6.0) (2026-12-11)

### ⚠ BREAKING CHANGES

* NdefCodec.decodeMessage throws on bytes after the record with the ME flag and on records that encodeMessage rejects, as Android does. Pass the NDEF message alone, not the tag memory around it.
* **deps:** nitro-nfc requires NitroUI 0.6.x (nitro-ui-renderer >=0.6.0 <0.7.0).

### Bug Fixes

* **android:** ignore NFC intents without a tag ([2d67a43](https://github.com/tastydev/nitro-nfc/commit/2d67a431c097a7ace56ec4a2908d7bcc259dd5fb))
* **ios:** free the reader after a reload while a tag is connected ([0f57620](https://github.com/tastydev/nitro-nfc/commit/0f5762059e3c61d7aaaf93213888ad5e9354a6e6))
* **ios:** ignore universal links that didn't come from a tag ([1b19f5b](https://github.com/tastydev/nitro-nfc/commit/1b19f5bdc1f8e2f3ba52f621b497cbcba017bfee))
* make NdefCodec.decodeMessage reject trailing bytes and invalid records ([16ef09c](https://github.com/tastydev/nitro-nfc/commit/16ef09c2d084da9a47718d4b3a2cd93f2f45b556))
* reject short FAST_READ responses in readPageRange ([f61423a](https://github.com/tastydev/nitro-nfc/commit/f61423a93e69ac081687ae66bc7e5a3a03f39b65))
* send GET RESPONSE on the command's logical channel ([d120b2c](https://github.com/tastydev/nitro-nfc/commit/d120b2c8bd88ddc9221ec594aa5e04fe9f6e8ebb))

### Miscellaneous Chores

* **deps:** upgrade NitroUI to 0.6.0 ([9e58c09](https://github.com/tastydev/nitro-nfc/commit/9e58c09af6f0cc57643976da5f7fe06ecbe3603d))

## 0.1.0-beta.0 (2026-12-11)

### Features

* **example:** link to the NFC settings on Android ([009a64a](https://github.com/tastydev/nitro-nfc/commit/009a64ae7b72c493cf6e804ce4843227f6dd0031))
* **example:** redesign the example app around four task tabs ([a9152cd](https://github.com/tastydev/nitro-nfc/commit/a9152cd29ba051b4fe833ece7529adc8eb8041d5))
* **example:** show per-APDU timings in the batching benchmark ([2a27c20](https://github.com/tastydev/nitro-nfc/commit/2a27c207c67d1e38e3a0481595439208be48ce6a))
* **ios:** implement the iOS API with CoreNFC ([ca90d62](https://github.com/tastydev/nitro-nfc/commit/ca90d62e70004f38dc82e3a5d66d93bf76331e58))

### Bug Fixes

* **example:** close the iOS keyboard on a tap outside the field ([28656f2](https://github.com/tastydev/nitro-nfc/commit/28656f23ca7b011e537e831ae30793678437e6d5))
* **example:** let iOS users close the keyboard ([298c522](https://github.com/tastydev/nitro-nfc/commit/298c522edfb872f0b95d78b8cc70cbe926906bc4))
* **example:** stop Android from cutting off one-line labels ([7970600](https://github.com/tastydev/nitro-nfc/commit/797060034d96c9235668e6b98b133e1d5ec913ed))
