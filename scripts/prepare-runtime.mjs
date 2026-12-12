#!/usr/bin/env node
/**
 * Materialize the harness runtime into resources/runtime.
 *
 * Input: vendor/dsh-runtime/<KERNEL_VERSION>/*.tgz (built from the official
 * deepseek-harness tag) plus the Node executable running this script.
 * Output: a self-contained runtime the shell can spawn, described by runtime.json.
 *
 * The install runs in a temporary directory outside the repository: Yarn 4
 * otherwise treats the shell's own package.json as the project root.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kernelVersion = readKernelVersion()
const vendor = join(root, 'vendor', 'dsh-runtime', kernelVersion)
const runtime = join(root, 'resources', 'runtime')

if (!existsSync(vendor)) throw new Error(`kernel tarballs missing: ${vendor}`)
const tarballs = readdirSync(vendor).filter(name => name.endsWith('.tgz'))
if (tarballs.length === 0) throw new Error(`no tarballs in ${vendor}`)

/** deepseek-ai-dsh-client-ui-x-0.3.0-alpha.1.tgz → @deepseek-ai/dsh-client-ui-x */
const packageName = file => {
  const base = file.slice(0, -'.tgz'.length)
  const suffix = `-${kernelVersion}`
  if (!base.endsWith(suffix)) throw new Error(`unexpected tarball name: ${file}`)
  return `@deepseek-ai/${base.slice('deepseek-ai-'.length, -suffix.length)}`
}

const stage = join(tmpdir(), `dsh-shell-runtime-${String(process.pid)}`)
rmSync(stage, { recursive: true, force: true })
mkdirSync(stage, { recursive: true })

const resolutions = {}
for (const file of tarballs) {
  const name = packageName(file)
  const target = `file:${join(vendor, file).replaceAll('\\', '/')}`
  resolutions[`${name}@npm:${kernelVersion}`] = target
  resolutions[`${name}@npm:^${kernelVersion}`] = target
}

writeFileSync(
  join(stage, 'package.json'),
  `${JSON.stringify({
    name: 'dsh-shell-runtime',
    private: true,
    packageManager: 'yarn@4.18.0',
    dependencies: { '@deepseek-ai/dsh': kernelVersion },
    resolutions,
  }, null, 2)}\n`,
)
writeFileSync(join(stage, '.yarnrc.yml'), 'nodeLinker: node-modules\n')

console.log(`installing ${String(tarballs.length)} kernel packages for ${kernelVersion}…`)
const install = () => execFileSync(process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'corepack',
  process.platform === 'win32' ? ['/d', '/s', '/c', 'corepack', 'yarn', 'install'] : ['yarn', 'install'],
  { cwd: stage, stdio: 'inherit', env: { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: '0', YARN_ENABLE_IMMUTABLE_INSTALLS: 'false' } })

install()

// Peers the harness declares are not always auto-installed; add whatever is
// missing and install once more so the runtime is self-contained.
const missingPeers = collectMissingPeers(join(stage, 'node_modules'))
if (missingPeers.size > 0) {
  console.log(`adding ${String(missingPeers.size)} missing peer packages…`)
  const manifestPath = join(stage, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  for (const [name, range] of missingPeers) manifest.dependencies[name] = range
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  rmSync(join(stage, 'node_modules'), { recursive: true, force: true })
  install()
}

if (!existsSync(join(stage, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'))) {
  throw new Error('install finished without @deepseek-ai/dsh')
}

rmSync(runtime, { recursive: true, force: true })
mkdirSync(runtime, { recursive: true })
cpSync(join(stage, 'node_modules'), join(runtime, 'node_modules'), { recursive: true })
copyFileSync(join(stage, 'package.json'), join(runtime, 'package.json'))
copyFileSync(join(stage, 'yarn.lock'), join(runtime, 'yarn.lock'))
copyFileSync(join(stage, '.yarnrc.yml'), join(runtime, '.yarnrc.yml'))
if (existsSync(join(stage, '.yarn'))) cpSync(join(stage, '.yarn'), join(runtime, '.yarn'), { recursive: true })

mkdirSync(join(runtime, 'bin'), { recursive: true })
const nodeExe = join(runtime, 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
copyFileSync(process.execPath, nodeExe)
writeFileSync(
  join(runtime, 'runtime.json'),
  `${JSON.stringify({
    kernel: kernelVersion,
    node: nodeExe,
    packages: tarballs.length,
    platform: process.platform,
    arch: process.arch,
  }, null, 2)}\n`,
)

rmSync(stage, { recursive: true, force: true })
console.log(`runtime ready: ${runtime}`)

function readKernelVersion() {
  const caps = join(root, 'src', 'caps.ts')
  const source = execFileSync(process.execPath, ['-e', `
    const fs = require('node:fs')
    const text = fs.readFileSync(${JSON.stringify(caps)}, 'utf8')
    const match = /KERNEL_VERSION = '([^']+)'/.exec(text)
    if (!match) throw new Error('KERNEL_VERSION not found')
    process.stdout.write(match[1])
  `], { encoding: 'utf8' })
  return source.trim()
}

/** Peers declared by installed packages that are absent from node_modules. */
function collectMissingPeers(nodeModules) {
  const missing = new Map()
  const scan = dir => {
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue
      if (entry.name.startsWith('@')) {
        for (const child of readdirSync(join(dir, entry.name))) scanPackage(join(dir, entry.name, child))
      } else {
        scanPackage(join(dir, entry.name))
      }
    }
  }
  const scanPackage = pkgDir => {
    const manifestPath = join(pkgDir, 'package.json')
    if (!existsSync(manifestPath)) return
    let manifest
    try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) } catch { return }
    for (const [name, range] of Object.entries(manifest.peerDependencies ?? {})) {
      if (!name.startsWith('@deepseek-ai/')) continue
      if (!existsSync(join(nodeModules, ...name.split('/')))) missing.set(name, range)
    }
  }
  scan(nodeModules)
  return missing
}
