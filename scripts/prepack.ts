// Runs as the `prepack` script of packages/nitro-nfc, so before every `bun pm pack` and `npm pack`.
// Generates the Nitro bindings that ship in the tarball and copies the root README and LICENSE,
// which npm shows on the package page. Both copies are gitignored inside the package.
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const packageDirectory = join(root, 'packages', 'nitro-nfc')

const specs = Bun.spawnSync([process.execPath, 'run', 'specs'], {
  cwd: packageDirectory,
  stdout: 'inherit',
  stderr: 'inherit',
})
if (specs.exitCode !== 0) process.exit(specs.exitCode ?? 1)

for (const file of ['README.md', 'LICENSE']) {
  copyFileSync(join(root, file), join(packageDirectory, file))
}
