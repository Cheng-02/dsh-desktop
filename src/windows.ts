import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import type { ShellSettings } from './settings'

export function createMainWindow(url: string, settings: ShellSettings, preload: string): BrowserWindow {
  const window = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    backgroundColor: '#101014',
    title: 'DSH Shell',
    autoHideMenuBar: true,
    webPreferences: {
      preload,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  if (settings.maximize) window.maximize()
  window.once('ready-to-show', () => window.show())
  // Anything that is not the harness origin goes to the system browser.
  window.webContents.setWindowOpenHandler(({ url: target }) => {
    void shell.openExternal(target)
    return { action: 'deny' }
  })
  void window.loadURL(url)
  return window
}

export function createWizardWindow(preload: string, userData: string): BrowserWindow {
  const window = new BrowserWindow({
    width: 720,
    height: 640,
    resizable: false,
    title: 'DSH Shell 首次设置',
    autoHideMenuBar: true,
    backgroundColor: '#101014',
    webPreferences: {
      preload,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  void window.loadFile(join(userData, 'wizard.html'))
  return window
}

export function createErrorWindow(message: string, logPath: string, preload: string, userData: string): BrowserWindow {
  const window = new BrowserWindow({
    width: 760,
    height: 460,
    title: 'DSH Shell — 启动失败',
    autoHideMenuBar: true,
    backgroundColor: '#101014',
    webPreferences: {
      preload,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  const query = new URLSearchParams({ message, log: logPath }).toString()
  void window.loadFile(join(userData, 'error.html'), { search: `?${query}` })
  return window
}
