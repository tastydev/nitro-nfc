import { Appearance, registerApp } from 'nitro-ui-renderer'
import { App } from './App'

// The example is designed dark only. Forcing the dark interface also turns the native tab bar, sheets and text
// fields dark, on both platforms.
Appearance.setColorScheme('dark')

registerApp(App)
