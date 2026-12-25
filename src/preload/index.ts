import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { OverlayApi } from '../shared/types'

function subscribe<T>(channel: string, cb: (value: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, value: T) => cb(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: OverlayApi = {
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateConfig: (patch) => ipcRenderer.invoke('config:update', patch),
  getState: () => ipcRenderer.invoke('app:state'),
  chooseWowFolder: () => ipcRenderer.invoke('wow:choose-folder'),
  validateWowPath: (path) => ipcRenderer.invoke('wow:validate', path),
  startOverlay: (path) => ipcRenderer.invoke('app:start-overlay', path),
  installAddon: (path) => ipcRenderer.invoke('addon:install', path),
  listPulls: () => ipcRenderer.invoke('pulls:list'),
  getPull: (id) => ipcRenderer.invoke('pulls:get', id),
  openReport: () => ipcRenderer.invoke('app:open-report'),
  onPullsChanged: (cb) => subscribe('pulls:changed', cb),
  getNotes: () => ipcRenderer.invoke('notes:get'),
  setNote: (pullId, text) => ipcRenderer.invoke('notes:set', pullId, text),
  onNotesChanged: (cb) => subscribe('notes:changed', cb),
  getBossBreakdown: (encounterId, difficultyId) => ipcRenderer.invoke('pulls:boss-breakdown', encounterId, difficultyId),
  listRuns: () => ipcRenderer.invoke('runs:list'),
  getRun: (id) => ipcRenderer.invoke('runs:get', id),
  onRunsChanged: (cb) => subscribe('runs:changed', cb),
  toggleEditMode: () => ipcRenderer.invoke('overlay:toggle-edit'),
  onSnapshot: (cb) => subscribe('combat:update', cb),
  onLogStatus: (cb) => subscribe('log:status', cb),
  onEditMode: (cb) => subscribe('overlay:edit-mode', cb),
  onConfigChanged: (cb) => subscribe('config:changed', cb),
  getUpdateStatus: () => ipcRenderer.invoke('update:status'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateStatus: (cb) => subscribe('update:status', cb),
  getLogsInfo: (days) => ipcRenderer.invoke('logs:info', days),
  cleanupLogs: (days) => ipcRenderer.invoke('logs:cleanup', days),
  getLaunchAtLogin: () => ipcRenderer.invoke('app:login-get'),
  setLaunchAtLogin: (enabled) => ipcRenderer.invoke('app:login-set', enabled),
  copyText: (text) => ipcRenderer.invoke('share:copy-text', text),
  shareImage: (target, action) => ipcRenderer.invoke('share:image', target, action),
  cardReady: (size) => ipcRenderer.send('card:ready', size),
  setTitleBarColors: (colors) => ipcRenderer.send('window:titlebar', colors),
  openPro: () => ipcRenderer.invoke('app:open-pro'),
  openLegal: (page) => ipcRenderer.invoke('app:open-legal', page),
  openSettings: () => ipcRenderer.invoke('app:open-settings'),
  sendFeedback: (input) => ipcRenderer.invoke('feedback:send', input),
  exportReport: (target, format) => ipcRenderer.invoke('share:export', target, format),
  getAccount: () => ipcRenderer.invoke('account:state'),
  signIn: () => ipcRenderer.invoke('account:sign-in'),
  cancelSignIn: () => ipcRenderer.invoke('account:cancel'),
  signOut: () => ipcRenderer.invoke('account:sign-out'),
  deleteAccount: () => ipcRenderer.invoke('account:delete'),
  onAccountChanged: (cb) => subscribe('account:changed', cb),
  refreshAccount: () => ipcRenderer.invoke('account:refresh'),
  openBilling: (kind, plan, interval) => ipcRenderer.invoke('account:billing', kind, plan, interval),
  getDiscordWebhook: () => ipcRenderer.invoke('discord:get'),
  setDiscordWebhook: (url) => ipcRenderer.invoke('discord:set', url),
  removeDiscordWebhook: () => ipcRenderer.invoke('discord:remove'),
  testDiscord: () => ipcRenderer.invoke('discord:test'),
  getDiscordStatus: () => ipcRenderer.invoke('discord:status'),
  onDiscordStatus: (cb) => subscribe('discord:status', cb),
  shareToDiscord: (target) => ipcRenderer.invoke('share:discord', target)
}

contextBridge.exposeInMainWorld('api', api)
