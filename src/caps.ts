/**
 * The only file that knows what the kernel looks like.
 *
 * When upgrading DeepSeek Harness, this file and `npm run runtime` are the
 * complete migration surface. Nothing else in the shell may hard-code kernel
 * paths, package names or version numbers.
 */
import { join } from 'node:path'
import { readFileSync } from 'node:fs'

/** Version of @deepseek-ai/dsh carried in vendor/dsh-runtime. */
export const KERNEL_VERSION = '0.3.0-alpha.1'

/** Identity of this application; must match package.json "build". */
export const caps = {
  productName: 'DSH Shell',
  appId: 'com.banpingcu.dshshell',
  /** Directory under the user's home that holds profile, logs and settings. */
  defaultDataDirName: '.dshshell',
  /** Profile name handed to the CLI; created on first boot under DSH_HOME. */
  profileName: 'web',
  /** CLI entry, relative to the runtime directory. */
  cliEntry: ['node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'],
  /** Prefix the CLI prints before the web URL. */
  readyPrefix: 'dsh web:',
  kernelVersion: KERNEL_VERSION,
} as const

/** Absolute path of the runtime directory (resources/runtime when packaged). */
export function runtimeDir(isPackaged: boolean, appRoot: string): string {
  return isPackaged ? join(process.resourcesPath, 'runtime') : join(appRoot, 'resources', 'runtime')
}

/** CLI script path inside the runtime. */
export function cliPath(runtime: string): string {
  return join(runtime, ...caps.cliEntry)
}

/** Node executable bundled with the runtime, falling back to the host process. */
export function nodePath(runtime: string): string {
  try {
    const manifest = JSON.parse(readFileSync(join(runtime, 'runtime.json'), 'utf8')) as { node?: string }
    if (typeof manifest.node === 'string' && manifest.node.length > 0) return manifest.node
  } catch {
    // Dev trees before `npm run runtime` have no manifest.
  }
  return process.execPath
}
