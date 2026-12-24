// Atualização automática a partir das releases do GitHub (configuradas em "build.publish" no package.json).
// O electron-updater lê o latest.yml da release mais recente, baixa o instalador em segundo plano
// (confere o sha512) e instala ao fechar o app, ou na hora pelo botão "Reiniciar e atualizar".
import { t } from '../shared/i18n'
import { app } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { UpdateInfo } from 'electron-updater'
import type { UpdateStatus } from '../shared/types'

/** Primeira checagem depois de abrir (não disputa o início com a leitura do log). */
const FIRST_CHECK_MS = 15_000
const CHECK_EVERY_MS = 4 * 60 * 60 * 1000

let status: UpdateStatus = { state: 'disabled', currentVersion: app.getVersion() }
let listener: (s: UpdateStatus) => void = () => {}

function set(patch: Partial<UpdateStatus>): void {
  status = { ...status, ...patch }
  listener(status)
}

function releaseInfo(info: UpdateInfo): Partial<UpdateStatus> {
  const notes = info.releaseNotes
  const releaseNotes =
    typeof notes === 'string' ? notes : Array.isArray(notes) ? notes.map((n) => n.note ?? '').join('\n') : undefined
  return { version: info.version, releaseNotes: releaseNotes || undefined, releaseDate: info.releaseDate }
}

export function updateStatus(): UpdateStatus {
  return status
}

export function startUpdater(onChange: (s: UpdateStatus) => void): void {
  listener = onChange
  // No dev não há app-update.yml nem instalador para trocar
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.logger = null

  autoUpdater.on('checking-for-update', () => set({ state: 'checking', message: undefined }))
  autoUpdater.on('update-not-available', () => set({ state: 'none', checkedAt: Date.now() }))
  autoUpdater.on('update-available', (info) =>
    set({ state: 'downloading', percent: 0, checkedAt: Date.now(), ...releaseInfo(info) })
  )
  autoUpdater.on('download-progress', (p) => set({ state: 'downloading', percent: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (info) => set({ state: 'ready', percent: 100, ...releaseInfo(info) }))
  autoUpdater.on('error', (err) =>
    // Sem internet etc.: só registra; tenta de novo na próxima checagem
    set({ state: 'error', message: err?.message?.split('\n')[0] ?? t('updates.unknownError'), checkedAt: Date.now() })
  )

  set({ state: 'idle' })
  setTimeout(checkForUpdates, FIRST_CHECK_MS)
  setInterval(checkForUpdates, CHECK_EVERY_MS)
}

export function checkForUpdates(): void {
  // Já baixada ou baixando: não recomeça
  if (status.state === 'disabled' || status.state === 'ready' || status.state === 'downloading') return
  autoUpdater.checkForUpdates().catch(() => {
    // o evento 'error' já atualizou o estado
  })
}

/** Fecha o app, roda o instalador sem janelas e abre a versão nova. */
export function installUpdate(): void {
  if (status.state !== 'ready') return
  autoUpdater.quitAndInstall(true, true)
}
