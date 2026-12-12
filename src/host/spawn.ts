import { spawn, type ChildProcess } from 'node:child_process'
import { createWriteStream, mkdirSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { caps, cliPath, nodePath } from '../caps'
import type { ShellSettings } from '../settings'

export interface Host {
  url: string
  child: ChildProcess
  stop(): Promise<void>
}

export interface HostOptions {
  runtime: string
  settings: ShellSettings
  onLog?: (line: string, stream: 'stdout' | 'stderr') => void
  timeoutMs?: number
}

const READY_TIMEOUT_MS = 180_000

/** First non-internal IPv4 address, or undefined when the machine has none. */
export function lanAddress(): string | undefined {
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) return entry.address
    }
  }
  return undefined
}

/**
 * Start the harness CLI and resolve once it prints the authenticated URL.
 * The CLI owns profiles, plugins and sessions; this shell only supervises it.
 */
export function startHost(options: HostOptions): Promise<Host> {
  const { runtime, settings } = options
  const logs = join(settings.dataDir, 'logs')
  mkdirSync(logs, { recursive: true })
  const log = createWriteStream(join(logs, 'host.log'), { flags: 'a' })

  const args = [cliPath(runtime), '--profile', caps.profileName, '--no-open', '--port', '0']
  const address = settings.lan ? lanAddress() : undefined
  if (address !== undefined) args.push('--host', address)

  const child = spawn(nodePath(runtime), args, {
    cwd: settings.dataDir,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', DSH_HOME: settings.dataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

  return new Promise<Host>((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      child.kill()
      reject(new Error(`Host did not report a URL within ${Math.round((options.timeoutMs ?? READY_TIMEOUT_MS) / 1000)}s`))
    }, options.timeoutMs ?? READY_TIMEOUT_MS)

    const fail = (error: Error): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    }

    const stop = async (): Promise<void> => {
      if (child.exitCode !== null || child.signalCode !== null) return
      const exited = new Promise<void>(resolveExit => child.once('exit', () => resolveExit()))
      child.kill()
      const killed = new Promise<void>(resolveKill => setTimeout(resolveKill, 5000))
      await Promise.race([exited, killed])
      child.kill('SIGKILL')
    }

    let pending = ''
    child.stdout?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      log.write(chunk)
      pending += chunk
      pending = pending.slice(-8192)
      options.onLog?.(chunk.trimEnd(), 'stdout')
      if (settled) return
      const match = new RegExp(`${escapeRegExp(caps.readyPrefix)}\\s+(http:\\/\\/\\S+)`).exec(pending)
      if (match === null) return
      settled = true
      clearTimeout(timer)
      resolve({ url: match[1], child, stop })
    })
    child.stderr?.setEncoding('utf8')
    child.stderr?.on('data', (chunk: string) => {
      log.write(chunk)
      options.onLog?.(chunk.trimEnd(), 'stderr')
    })
    child.once('error', error => fail(error))
    child.once('exit', (code, signal) => fail(new Error(`Host exited before ready (code ${String(code)}, signal ${String(signal)})`)))
    child.once('close', () => log.end())
  })
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
