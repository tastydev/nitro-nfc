// Packs packages/nitro-nfc into .release/ exactly as the release workflow publishes it, then checks the
// tarball: everything a NitroUI app needs to build the module is there, nothing local leaked in, and the
// manifest has no workspace-only version protocols left. Prints the tarball path on success.
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = join(import.meta.dir, '..')
const packageDirectory = join(root, 'packages', 'nitro-nfc')
const releaseDirectory = join(root, '.release')
const manifest = await Bun.file(join(packageDirectory, 'package.json')).json()
const tarball = join(releaseDirectory, `${manifest.name}-${manifest.version}.tgz`)

rmSync(tarball, { force: true })
mkdirSync(releaseDirectory, { recursive: true })
// `bun pm pack` runs the package's prepack script and rewrites catalog: and workspace: versions.
const pack = Bun.spawnSync([process.execPath, 'pm', 'pack', '--destination', releaseDirectory], {
  cwd: packageDirectory,
  stdout: 'inherit',
  stderr: 'inherit',
})
if (pack.exitCode !== 0) process.exit(pack.exitCode ?? 1)

const files = readTarball(tarball)
const paths = [...files.keys()]
const problems: string[] = []

const requiredFiles = [
  'package/package.json',
  'package/README.md',
  'package/LICENSE',
  'package/nitro.json',
  'package/Package.swift',
  'package/src/index.ts',
  'package/cpp/core/NdefMessageDecoder.cpp',
  'package/ios/HybridNfc.swift',
  'package/android/src/main/java/com/margelo/nitro/nitronfc/HybridNfc.kt',
  'package/nitrogen/generated/shared/javascript/Nfc.cjs',
  'package/nitrogen/generated/shared/javascript/Nfc.d.cts',
]
for (const file of requiredFiles) {
  if (!files.has(file)) problems.push(`missing ${file}`)
}
const requiredDirectories = [
  'package/nitrogen/generated/android/',
  'package/nitrogen/generated/apple/',
  'package/nitrogen/generated/shared/c++/',
]
for (const directory of requiredDirectories) {
  if (!paths.some((path) => path.startsWith(directory))) problems.push(`missing ${directory}`)
}
const forbidden = [/\/node_modules\//, /\/\.build\//, /\/\.swiftpm\//, /\.DS_Store$/, /^package\/tsconfig\.json$/]
for (const path of paths) {
  if (forbidden.some((pattern) => pattern.test(path))) problems.push(`unexpected ${path}`)
}

const packedManifestText = new TextDecoder().decode(files.get('package/package.json'))
if (/"(catalog|workspace):/.test(packedManifestText)) {
  problems.push('package.json still contains a catalog: or workspace: version')
}
const packedManifest = JSON.parse(packedManifestText || '{}')
if (packedManifest.private) problems.push('package.json is private')
for (const peer of ['nitro-core', 'nitro-ui-renderer', 'react']) {
  if (packedManifest.peerDependencies?.[peer] === undefined) problems.push(`peerDependencies.${peer} is missing`)
}

if (problems.length > 0) {
  console.error(`\n${relative(root, tarball)} failed the package check:`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(`\n${relative(root, tarball)}: ${paths.length} files passed the package check.`)

/** Reads a .tgz into a map of entry path to contents (regular files only; ustar, pax and GNU long names). */
function readTarball(path: string): Map<string, Uint8Array> {
  const data = Bun.gunzipSync(new Uint8Array(readFileSync(path)))
  const decoder = new TextDecoder()
  const entries = new Map<string, Uint8Array>()
  let longName: string | undefined
  let offset = 0
  while (offset + 512 <= data.length) {
    const header = data.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break
    const field = (start: number, length: number) =>
      decoder.decode(header.subarray(start, start + length)).replace(/\0[\s\S]*$/, '')
    const size = Number.parseInt(field(124, 12).trim() || '0', 8)
    const type = field(156, 1)
    const prefix = field(345, 155)
    const name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100))
    const body = data.subarray(offset + 512, offset + 512 + size)
    longName = undefined
    if (type === 'x') {
      longName = decoder.decode(body).match(/\d+ path=([^\n]*)\n/)?.[1]
    } else if (type === 'L') {
      longName = decoder.decode(body).replace(/\0[\s\S]*$/, '')
    } else if (type === '0' || type === '') {
      entries.set(name, body)
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return entries
}
