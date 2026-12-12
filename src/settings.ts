import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { caps } from './caps'

export interface ShellSettings {
  /** Root that holds profiles, logs and this file. */
  dataDir: string
  /** Start the main window maximized. */
  maximize: boolean
  /** Open the harness URL in the system browser instead of a window. */
  openInBrowser: boolean
  /** Bind the harness to the first non-internal IPv4 so the LAN can reach it. */
  lan: boolean
  wizardDone: boolean
}

export const defaultSettings = (): ShellSettings => ({
  dataDir: join(homedir(), caps.defaultDataDirName),
  maximize: false,
  openInBrowser: false,
  lan: false,
  wizardDone: false,
})

/** Bootstrapping needs a data dir before the wizard has run. */
export function provisionalDataDir(): string {
  return join(homedir(), caps.defaultDataDirName)
}

export function settingsPath(dataDir: string): string {
  return join(dataDir, 'shell-settings.json')
}

export function loadSettings(dataDir = provisionalDataDir()): ShellSettings {
  try {
    const raw = JSON.parse(readFileSync(settingsPath(dataDir), 'utf8')) as Partial<ShellSettings>
    return { ...defaultSettings(), ...raw, dataDir }
  } catch {
    return { ...defaultSettings(), dataDir }
  }
}

export function saveSettings(settings: ShellSettings): void {
  mkdirSync(settings.dataDir, { recursive: true })
  writeFileSync(settingsPath(settings.dataDir), `${JSON.stringify(settings, null, 2)}\n`)
}

export function needsWizard(settings: ShellSettings): boolean {
  return !settings.wizardDone || !existsSync(settingsPath(settings.dataDir))
}
