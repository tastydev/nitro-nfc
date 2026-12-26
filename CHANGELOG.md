# Changelog

## [0.8.1](https://github.com/tastydev/nitro-nfc/compare/v0.8.0...v0.8.1) (2026-12-26)

### Features

* **hooks:** report why a reader session ended and share one adapter listener ([e30904d](https://github.com/tastydev/nitro-nfc/commit/e30904d2c76f8c4f98cefb24ea5dc31c89da4094))

## [0.8.0](https://github.com/tastydev/nitro-nfc/compare/v0.7.0...v0.8.0) (2026-12-25)

### ⚠ BREAKING CHANGES

* **deps:** nitro-nfc requires NitroUI 0.8.x (nitro-ui-renderer >=0.8.0 <0.9.0).

### Miscellaneous Chores

* **deps:** upgrade NitroUI to 0.8.0 ([490f2b5](https://github.com/tastydev/nitro-nfc/commit/490f2b5ac4ed3bfd75ea463175d681a34c1ddc5d))

## [0.7.0](https://github.com/tastydev/nitro-nfc/compare/v0.6.1...v0.7.0) (2026-12-22)

### ⚠ BREAKING CHANGES

* **deps:** iOS apps that forward background tags must update their SceneDelegate, because NitroUISceneDelegate now implements scene(_:continue:). Declare the method as `override func scene(_ scene: UIScene, continue userActivity: NSUserActivity)` and call `super.scene(scene, continue: userActivity)` after `NfcUserActivity.handle(userActivity)`. Without `override` the app does not compile.
* **deps:** nitro-nfc requires NitroUI 0.7.x (nitro-ui-renderer >=0.7.0 <0.8.0).

### Bug Fixes

* **android:** ignore replayed launch intents ([2c53ec9](https://github.com/tastydev/nitro-nfc/commit/2c53ec9d91d9d6d0c96ea37113ffc158fdebc85a))

### Miscellaneous Chores

* **deps:** upgrade NitroUI to 0.7.0 ([d055151](https://github.com/tastydev/nitro-nfc/commit/d0551518491ee0aba8a76f08b79a947488669612))

## [0.6.1](https://github.com/tastydev/nitro-nfc/compare/v0.6.0...v0.6.1) (2026-12-18)

### ⚠ BREAKING CHANGES

* **io:** transceiveMany rejects more than 256 frames or 1 MiB of command data. Split larger requests into batches that satisfy both limits.

### Bug Fixes

* **android:** reapply timeouts without closing existing connections ([3c3b2b7](https://github.com/tastydev/nitro-nfc/commit/3c3b2b739c45a8ea60489ee8718fba70182c6c3c))
* **apdu:** retry the current GET RESPONSE on length corrections ([021339a](https://github.com/tastydev/nitro-nfc/commit/021339a0aefcacf47a2c77c98ecedddb767c4626))
* **apdu:** stop retries and GET RESPONSE after session cancellation ([5cee26c](https://github.com/tastydev/nitro-nfc/commit/5cee26c9612d1341d5e3014b91677ef2de9f6804))
* **example:** bind permanent lock confirmation to the discovered tag ([88f4ca6](https://github.com/tastydev/nitro-nfc/commit/88f4ca6cc7ec2aba8d1d5a2ec13ace5dcc3c90b9))
* **example:** separate measured batching savings from estimated bridge overhead ([ae2f94d](https://github.com/tastydev/nitro-nfc/commit/ae2f94dc6d58044ebc118e3ee069a94071992bd7))
* **io:** bound cancellable batches, roll back timeout failures and correlate timings ([9beb934](https://github.com/tastydev/nitro-nfc/commit/9beb934cff0e0742d55597b649222e6df36be811))
* **reader:** filter native discoveries and share pending reader starts ([3dcd264](https://github.com/tastydev/nitro-nfc/commit/3dcd2642d9faf31a38a84d213881b17c8683fad2))
* **reader:** preserve inherited session options when filtering tags ([c65729e](https://github.com/tastydev/nitro-nfc/commit/c65729e79012553af5d9ce530ac0c46ec483bca2))

### Performance Improvements

* shrink the npm package from 1.31 MB to 0.35 MB unpacked (175 KB to 92 KB download) by leaving out the generated Nitro bindings ([ac88dc6](https://github.com/tastydev/nitro-nfc/commit/ac88dc63f808b317a08e3626f2182b5d79f387a2))

### Documentation

* **io:** flag the transceiveMany batch limits ([b061eae](https://github.com/tastydev/nitro-nfc/commit/b061eae1b57ea53a059be27f3ba9a0bef8628415))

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
