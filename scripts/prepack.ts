// Runs as the `prepack` script of packages/nitro-nfc, so before every `bun pm pack` and `npm pack`.
// Copies the root README and LICENSE, which npm shows on the package page. Both copies are gitignored
// inside the package. The Nitro bindings are not packed: each app generates them with `nitro-ui prepare`.
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const packageDirectory = join(root, 'packages', 'nitro-nfc')

for (const file of ['README.md', 'LICENSE']) {
  copyFileSync(join(root, file), join(packageDirectory, file))
}
