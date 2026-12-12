import { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, shell } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { caps, runtimeDir } from './caps'
import { startHost, type Host } from './host/spawn'
import { defaultSettings, loadSettings, needsWizard, saveSettings, type ShellSettings } from './settings'
import { createErrorWindow, createMainWindow, createWizardWindow } from './windows'

const appRoot = app.getAppPath()
const pagesDir = join(appRoot, 'pages')
const preloadPath = join(appRoot, 'dist', 'preload.js')
const iconPng =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAJUlEQVQ4jWNgYGD4z0AswK4YXzGuYnzFuIrxFeMrxleMrxgAAG1JD/8l0m9dAAAAAElFTkSuQmCC'

let settings: ShellSettings = loadSettings()
let host: Host | undefined
let mainWindow: BrowserWindow | undefined
let wizardWindow: BrowserWindow | undefined
let errorWindow: BrowserWindow | undefined
let tray: Tray | undefined
let stopping = false
let restarts = 0

const logPath = (): string => join(settings.dataDir, 'logs', 'host.log')

function runtimePath(): string {
  return runtimeDir(app.isPackaged, appRoot)
}

function openMain(url: string): void {
  if (mainWindow !== undefined && !mainWindow.isDestroyed()) {
    mainWindow.focus()
    return
  }
  mainWindow = createMainWindow(url, settings, preloadPath)
  mainWindow.on('close', event => {
    if (stopping) return
    event.preventDefault()
    mainWindow?.hide()
  })
  mainWindow.on('closed', () => {
    mainWindow = undefined
  })
}

function closeMain(): void {
  mainWindow?.destroy()
  mainWindow = undefined
}

function showError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error)
  closeMain()
  if (errorWindow !== undefined && !errorWindow.isDestroyed()) errorWindow.destroy()
  errorWindow = createErrorWindow(message, logPath(), preloadPath, pagesDir)
  errorWindow.on('closed', () => {
    errorWindow = undefined
  })
}

async function stopHost(): Promise<void> {
  const current = host
  host = undefined
  await current?.stop()
}

/** Boot the harness, then either show the window or hand the URL to the browser. */
async function boot(): Promise<void> {
  restarts = 0
  await bootAttempt()
}

async function bootAttempt(): Promise<void> {
  try {
    const started = await startHost({ runtime: runtimePath(), settings })
    host = started
    started.child.once('exit', () => {
      if (host !== started || stopping) return
      host = undefined
      restarts += 1
      if (restarts <= 3) {
        setTimeout(() => void bootAttempt(), 1000 * restarts)
        return
      }
      showError(new Error('Host 连续退出了 4 次，已停止自动重启。'))
    })
    if (settings.openInBrowser) {
      await shell.openExternal(started.url)
    } else {
      openMain(started.url)
    }
  } catch (error) {
    showError(error)
  }
}

async function restartService(): Promise<void> {
  await stopHost()
  await boot()
}

function createTray(): void {
  if (tray !== undefined) return
  tray = new Tray(nativeImage.createFromBuffer(Buffer.from(iconPng, 'base64')))
  tray.setToolTip(caps.productName)
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '打开主界面', click: () => (mainWindow !== undefined ? mainWindow.show() : void restartService()) },
      { label: '重启服务', click: () => void restartService() },
      { label: '打开日志目录', click: () => void shell.openPath(join(settings.dataDir, 'logs')) },
      { type: 'separator' },
      { label: '退出', click: () => void quit() },
    ]),
  )
  tray.on('double-click', () => mainWindow?.show())
}

async function quit(): Promise<void> {
  stopping = true
  await stopHost()
  app.quit()
}

async function finishWizard(values: Partial<ShellSettings>): Promise<void> {
  settings = { ...defaultSettings(), ...settings, ...values, wizardDone: true }
  mkdirSync(settings.dataDir, { recursive: true })
  saveSettings(settings)
  wizardWindow?.destroy()
  wizardWindow = undefined
  createTray()
  await boot()
}

function registerIpc(): void {
  ipcMain.handle('wizard:get', () => ({ settings, pages: pagesDir }))
  ipcMain.handle('wizard:choose-dir', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] })
    return result.canceled ? undefined : result.filePaths[0]
  })
  ipcMain.handle('wizard:finish', async (_event, values: Partial<ShellSettings>) => {
    await finishWizard(values)
  })
  ipcMain.handle('error:retry', async () => {
    errorWindow?.destroy()
    errorWindow = undefined
    await boot()
  })
  ipcMain.handle('error:open-log', () => shell.openPath(logPath()))
  ipcMain.handle('error:quit', () => void quit())
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow === undefined || mainWindow.isDestroyed()) void boot()
    else mainWindow.show()
  })

  app.on('window-all-closed', () => {
    if (tray === undefined) void quit()
  })

  app.on('before-quit', () => {
    stopping = true
  })

  void app.whenReady().then(async () => {
    registerIpc()
    if (needsWizard(settings)) {
      wizardWindow = createWizardWindow(preloadPath, pagesDir)
      return
    }
    createTray()
    await boot()
  })
}

