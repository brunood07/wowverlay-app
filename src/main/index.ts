import { pathToFileURL } from 'node:url'
import { app, BrowserWindow, clipboard, dialog, globalShortcut, ipcMain, Menu, nativeImage, screen, shell, Tray } from 'electron'
import { homedir, release as osRelease, version as osVersion } from 'node:os'
import { existsSync, promises as fsp } from 'node:fs'
import { join } from 'node:path'
import { CombatTracker, parseLine } from '../shared/combatLog'
import { PullAnalyzer } from '../shared/raidAnalysis'
import { getLocale, localeFromSystem, setLocale, t } from '../shared/i18n'
import type { ApiResult, ConfigPatch, ShareImageResult, ShareTarget } from '../shared/types'
import {
  accountApiUrl,
  accountCancel,
  accountClient,
  accountDelete,
  accountRefresh,
  accountSignIn,
  accountSignOut,
  accountState,
  initAccount
} from './account'
import { buildDiagnostics, cleanFeedback, sendFeedback } from './feedback'
import { exportFileName, reportCsv, reportJson } from '../shared/export/exportData'
import { createDiscordPoster } from './discordPost'
import { installAddon } from './addon'
import { CombatLogWatcher } from './combatLogWatcher'
import { loadConfig, updateConfig } from './config'
import { cleanupLogs, logsInfo } from './logFiles'
import { cardWindowOptions, renderCard } from './shareImage'
import { loadNotes, loadPulls, loadRuns, loadSpellNames, saveNotes, savePulls, saveRuns, saveSpellNames } from './pullStore'
import { cleanNote, pruneNotes, setNote, type Notes } from '../shared/notes'
import { checkForUpdates, installUpdate, startUpdater, updateStatus } from './updater'
import { DEFAULT_WOW_PATH, validateWowPath } from './wow'

// Nome exibido e pasta de dados fixos. A pasta continua sendo %APPDATA%/wow-overlay (nome antigo)
// para não perder config/pulls/runs ao renomear o app, e é a mesma no dev e na versão instalada.
app.setName('WoWverlay')
app.setPath('userData', join(app.getPath('appData'), 'wow-overlay'))
if (process.platform === 'win32') app.setAppUserModelId('dev.local.wow-overlay')

const SITE_URL = 'https://wowverlay.brunolabs.tech'
const EDIT_SHORTCUT = 'CommandOrControl+Shift+O'
const OVERLAY_SHORTCUT = 'CommandOrControl+Shift+H'
/** Argumento da entrada "iniciar com o Windows" (abre direto na bandeja). */
const AUTOSTART_ARG = '--autostart'
/** Intervalo mínimo entre envios para a tela quando chegam linhas novas. */
const PUSH_THROTTLE_MS = 100
/** Atualização periódica (duração do combate, estado "ao vivo", status do log). */
const TICK_MS = 500

let setupWin: BrowserWindow | null = null
let reportWin: BrowserWindow | null = null
let overlayWin: BrowserWindow | null = null
let tray: Tray | null = null
let watcher: CombatLogWatcher | null = null
let logsDir: string | null = null
let autoCleanupDone = false
let tracker: CombatTracker | null = null
/** O analisador vive por toda a execução (o histórico não some ao trocar a pasta). */
const analyzer = new PullAnalyzer()
/** Notas por pull (carregadas ao registrar o IPC, já sem as de pulls apagados) */
let notes: Notes = {}

// Recurso Pro: resumo no Discord (automático ou pelo diálogo de compartilhar)
const discordPoster = createDiscordPoster({
  source: {
    getPull: (id) => analyzer.get(id),
    listPulls: () => analyzer.list(),
    getRun: (id) => analyzer.getRun(id),
    getNotes: () => notes
  },
  client: accountClient,
  config: loadConfig,
  renderImage: async (target) => {
    const image = await renderShareImage(target)
    return image.isEmpty() ? null : image.toPNG()
  },
  onStatus: (status) => broadcast('discord:status', status)
})
let sentPullsVersion = -1
let broadcastTimer: NodeJS.Timeout | null = null
let editMode = false

/** resources/icons no dev; resources/icons empacotado junto do app instalado. */
function iconPath(file: string): string {
  return app.isPackaged ? join(process.resourcesPath, 'icons', file) : join(app.getAppPath(), 'resources', 'icons', file)
}

/** Altura da barra de título própria (a área dos botões do Windows é pintada com a cor que a página informa). */
const TITLEBAR_HEIGHT = 36
const titleBar: Partial<Electron.BrowserWindowConstructorOptions> = {
  titleBarStyle: 'hidden',
  titleBarOverlay: { color: '#14161c', symbolColor: '#e8e9ee', height: TITLEBAR_HEIGHT }
}

const webPreferences = {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  sandbox: true
}

function loadRoute(win: BrowserWindow, route: string): void {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) void win.loadURL(`${devUrl}#/${route}`)
  else void win.loadFile(join(__dirname, '../renderer/index.html'), { hash: `/${route}` })
}

/** Página do próprio app (build em file:// ou o servidor do Vite no dev); qualquer outra fica de fora */
function isAppUrl(url: string): boolean {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl && url.startsWith(devUrl)) return true
  return url.startsWith(pathToFileURL(join(__dirname, '../renderer/')).href)
}

// Segunda linha de defesa: nenhuma janela do app abre popups nem navega para fora das próprias páginas
// (links externos sempre passam pelo main, com shell.openExternal e endereços conferidos)
app.on('web-contents-created', (_e, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('will-navigate', (event, url) => {
    if (!isAppUrl(url)) event.preventDefault()
  })
  contents.on('will-attach-webview', (event) => event.preventDefault())
})

// ---------- Janelas ----------

function openSetupWindow(): void {
  if (setupWin) {
    setupWin.show()
    setupWin.focus()
    return
  }
  setupWin = new BrowserWindow({
    width: 760,
    height: 820,
    minWidth: 600,
    minHeight: 500,
    autoHideMenuBar: true,
    title: `WoWverlay: ${t('titlebar.settings')}`,
    icon: iconPath('icon.png'),
    backgroundColor: '#14161c',
    ...titleBar,
    show: false,
    webPreferences
  })
  setupWin.once('ready-to-show', () => setupWin?.show())
  setupWin.on('closed', () => (setupWin = null))
  loadRoute(setupWin, 'setup')
}

function openReportWindow(): void {
  if (reportWin) {
    reportWin.show()
    reportWin.focus()
    return
  }
  reportWin = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 820,
    minHeight: 520,
    autoHideMenuBar: true,
    title: `WoWverlay: ${t('titlebar.report')}`,
    icon: iconPath('icon.png'),
    backgroundColor: '#14161c',
    ...titleBar,
    show: false,
    webPreferences
  })
  reportWin.once('ready-to-show', () => reportWin?.show())
  reportWin.on('closed', () => (reportWin = null))
  loadRoute(reportWin, 'report')
}

function createOverlayWindow(): void {
  if (overlayWin) return
  const { bounds } = screen.getPrimaryDisplay()
  overlayWin = new BrowserWindow({
    ...bounds,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    focusable: false,
    hasShadow: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    show: false,
    webPreferences
  })
  // 'screen-saver' é o nível mais alto: fica acima do WoW em "Janela (tela cheia)".
  overlayWin.setAlwaysOnTop(true, 'screen-saver')
  overlayWin.setIgnoreMouseEvents(true, { forward: true })
  overlayWin.once('ready-to-show', () => overlayWin?.showInactive())
  overlayWin.webContents.on('did-finish-load', () => overlayWin?.webContents.send('overlay:edit-mode', editMode))
  overlayWin.on('closed', () => (overlayWin = null))
  loadRoute(overlayWin, 'overlay')
}

/** Mostra ou fecha a janela do overlay conforme a config (a leitura do log continua igual). */
function syncOverlay(): void {
  const show = watcher !== null && loadConfig().overlayEnabled
  if (show) createOverlayWindow()
  else if (overlayWin) {
    if (editMode) setEditMode(false)
    overlayWin.close()
    overlayWin = null
  }
  refreshTrayMenu()
}

function setOverlayEnabled(enabled: boolean): void {
  broadcast('config:changed', updateConfig({ overlayEnabled: enabled }))
  syncOverlay()
}

function setEditMode(enabled: boolean): void {
  editMode = enabled
  if (overlayWin) {
    overlayWin.setIgnoreMouseEvents(!enabled, { forward: true })
    overlayWin.webContents.send('overlay:edit-mode', enabled)
  }
  refreshTrayMenu()
}

// ---------- Leitura do combat log ----------

function startTracking(dir: string): void {
  stopTracking()
  logsDir = dir
  tracker = new CombatTracker()
  watcher = new CombatLogWatcher(dir)
  watcher.on('lines', (lines: string[]) => {
    for (const l of lines) {
      const ev = parseLine(l)
      if (!ev) continue
      tracker?.handleEvent(ev)
      analyzer.handleEvent(ev)
    }
    schedulePush()
  })
  watcher.start()
  broadcastTimer = setInterval(push, TICK_MS)
  void autoCleanup()
}

/** Limpeza automática dos logs antigos, uma vez por execução (se ligada). */
async function autoCleanup(): Promise<void> {
  const { logCleanup } = loadConfig()
  if (autoCleanupDone || !logCleanup.auto || !logsDir) return
  autoCleanupDone = true
  const r = await cleanupLogs(logsDir, logCleanup.days, watcher?.status().file ?? null)
  if (r.removed > 0) console.log(`[wow-overlay] ${r.removed} logs antigos movidos para a Lixeira`)
}

function launchAtLogin() {
  return {
    available: app.isPackaged,
    enabled: app.isPackaged && app.getLoginItemSettings({ args: [AUTOSTART_ARG] }).openAtLogin
  }
}

let pushTimer: NodeJS.Timeout | null = null
let lastPushAt = 0

/** Envia logo que chegam dados, sem passar de um envio a cada PUSH_THROTTLE_MS. */
function schedulePush(): void {
  if (pushTimer) return
  const wait = Math.max(0, PUSH_THROTTLE_MS - (Date.now() - lastPushAt))
  pushTimer = setTimeout(() => {
    pushTimer = null
    push()
  }, wait)
}

function push(): void {
  if (!tracker || !watcher) return
  lastPushAt = Date.now()
  tracker.expireIfIdle(watcher.msSinceLastLine)
  if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('combat:update', tracker.snapshot())
  broadcast('log:status', watcher.status())
  if (analyzer.version !== sentPullsVersion) {
    sentPullsVersion = analyzer.version
    broadcast('pulls:changed', analyzer.list())
    broadcast('runs:changed', analyzer.listRuns())
  }
}

function stopTracking(): void {
  watcher?.stop()
  watcher = null
  tracker = null
  if (broadcastTimer) clearInterval(broadcastTimer)
  broadcastTimer = null
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = null
}

// ---------- Bandeja ----------

function createTrayIcon(): Electron.NativeImage {
  // tray.png (16 px) + tray@2x.png (32 px) são escolhidos conforme a escala do monitor
  const img = nativeImage.createFromPath(iconPath('tray.png'))
  return img.isEmpty() ? nativeImage.createFromPath(iconPath('icon.png')).resize({ width: 16, height: 16 }) : img
}

function refreshTrayMenu(): void {
  if (!tray) return
  const update = updateStatus()
  tray.setContextMenu(
    Menu.buildFromTemplate([
      ...(update.state === 'ready'
        ? [
            { label: t('tray.restartUpdate', { v: update.version ?? '' }), click: installUpdate },
            { type: 'separator' as const }
          ]
        : []),
      {
        label: t('tray.showOverlay'),
        type: 'checkbox' as const,
        checked: loadConfig().overlayEnabled,
        enabled: watcher !== null,
        click: (item) => setOverlayEnabled(item.checked)
      },
      {
        label: editMode ? t('tray.finishEdit') : t('tray.moveWidgets'),
        enabled: overlayWin !== null,
        click: () => setEditMode(!editMode)
      },
      { label: t('tray.report'), click: openReportWindow },
      { label: t('tray.settings'), click: openSetupWindow },
      { type: 'separator' },
      { label: t('tray.quit'), click: () => app.quit() }
    ])
  )
}

// ---------- IPC ----------

function broadcast(channel: string, payload: unknown): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(channel, payload)
  }
}

function registerIpc(): void {
  ipcMain.handle('config:get', () => loadConfig())

  // Toda alteração de configuração é salva e enviada às janelas abertas (efeito imediato no overlay).
  ipcMain.handle('config:update', (_e, patch: ConfigPatch) => {
    const cfg = updateConfig(patch)
    if ('language' in patch) {
      setLocale(cfg.language)
      refreshTrayMenu()
      for (const win of [setupWin, reportWin]) win?.setTitle(`WoWverlay: ${t(win === reportWin ? 'titlebar.report' : 'titlebar.settings')}`)
    }
    broadcast('config:changed', cfg)
    if ('overlayEnabled' in patch) syncOverlay()
    return cfg
  })

  ipcMain.handle('app:state', () => ({ overlayRunning: watcher !== null }))

  ipcMain.handle('wow:choose-folder', async () => {
    const opts: Electron.OpenDialogOptions = {
      title: t('main.chooseFolder'),
      properties: ['openDirectory'],
      defaultPath: existsSync(DEFAULT_WOW_PATH) ? DEFAULT_WOW_PATH : undefined
    }
    const res = setupWin ? await dialog.showOpenDialog(setupWin, opts) : await dialog.showOpenDialog(opts)
    return res.canceled ? null : (res.filePaths[0] ?? null)
  })

  ipcMain.handle('wow:validate', (_e, path: string) => validateWowPath(path))

  ipcMain.handle('addon:install', async (_e, path: string) => {
    const v = await validateWowPath(path)
    if (!v.ok || !v.retailDir) {
      return { ok: false, message: v.message, status: { installed: false, upToDate: false, version: null } }
    }
    return installAddon(v.retailDir)
  })

  ipcMain.handle('app:start-overlay', async (_e, path: string) => {
    const v = await validateWowPath(path)
    if (!v.ok || !v.logsDir) return v
    broadcast('config:changed', updateConfig({ wowPath: path }))
    startTracking(v.logsDir)
    syncOverlay()
    return v
  })

  ipcMain.handle('overlay:toggle-edit', () => setEditMode(!editMode))

  notes = pruneNotes(loadNotes(), analyzer.list().map((p) => p.id))
  ipcMain.handle('notes:get', () => notes)
  ipcMain.handle('notes:set', (_e, pullId: unknown, text: unknown) => {
    const clean = cleanNote(text)
    if (typeof pullId !== 'string' || clean === null || !analyzer.get(pullId)) return notes
    notes = setNote(notes, pullId, clean)
    saveNotes(notes)
    broadcast('notes:changed', notes)
    return notes
  })
  ipcMain.handle('pulls:list', () => analyzer.list())
  ipcMain.handle('pulls:get', (_e, id: string) => analyzer.get(id))
  ipcMain.handle('pulls:boss-breakdown', (_e, encounterId: number, difficultyId: number) =>
    analyzer.bossBreakdown(encounterId, difficultyId)
  )
  ipcMain.handle('runs:list', () => analyzer.listRuns())
  ipcMain.handle('runs:get', (_e, id: string) => analyzer.getRun(id))
  ipcMain.handle('app:open-report', () => openReportWindow())

  ipcMain.handle('logs:info', (_e, days: number) =>
    logsDir ? logsInfo(logsDir, days, watcher?.status().file ?? null) : null
  )
  ipcMain.handle('logs:cleanup', (_e, days: number) =>
    logsDir ? cleanupLogs(logsDir, days, watcher?.status().file ?? null) : null
  )
  ipcMain.handle('app:login-get', () => launchAtLogin())
  ipcMain.handle('app:login-set', (_e, enabled: boolean) => {
    // No dev registraria o electron.exe: só no app instalado
    if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: enabled, args: [AUTOSTART_ARG] })
    return launchAtLogin()
  })

  ipcMain.on('window:titlebar', (e, colors: { color: string; symbolColor: string }) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (win && !win.isDestroyed() && /^#[0-9a-f]{6}$/i.test(colors.color) && /^#[0-9a-f]{6}$/i.test(colors.symbolColor)) {
      win.setTitleBarOverlay({ ...colors, height: TITLEBAR_HEIGHT })
    }
  })
  // Página do WoWverlay Pro no site, no idioma do app (endereço fixo: a página não escolhe a URL)
  ipcMain.handle('app:open-pro', () => {
    const path = { 'pt-BR': '', en: 'en/', es: 'es/' }[getLocale()]
    return shell.openExternal(`${SITE_URL}/${path}#pro`)
  })
  // Sugestões e bugs (funciona sem conta; com conta, o relato fica ligado a ela)
  ipcMain.handle('feedback:send', async (_e, input: unknown) => {
    const clean = cleanFeedback(input)
    if (!clean) return { ok: false, error: 'invalid_request' }
    let diagnostics: string | undefined
    if (clean.includeDiagnostics) {
      const cfg = loadConfig()
      const v = cfg.wowPath ? await validateWowPath(cfg.wowPath).catch(() => null) : null
      const acc = accountState()
      diagnostics = buildDiagnostics(
        {
          now: Date.now(),
          wowFolderSet: !!cfg.wowPath,
          logsFound: !!v?.logsDir,
          log: watcher?.status() ?? null,
          addon: v?.addon ?? null,
          update: updateStatus(),
          pulls: analyzer.list().length,
          runs: analyzer.listRuns().length,
          overlayEnabled: cfg.overlayEnabled,
          language: getLocale(),
          account: acc.status === 'signed-in' ? `entrou (${acc.user?.plan ?? '?'})` : acc.enabled ? 'fora' : 'contas fechadas',
          discordAuto: cfg.discordAuto.enabled
        },
        homedir()
      )
    }
    return sendFeedback(
      clean,
      {
        apiUrl: accountApiUrl(),
        client: accountClient(),
        appVersion: app.getVersion(),
        os: `${osVersion()} (${osRelease()})`,
        locale: getLocale()
      },
      diagnostics
    )
  })
  // Abre as Configurações (aviso de novidades no Relatório)
  ipcMain.handle('app:open-settings', () => openSetupWindow())
  // Termos de uso / Política de privacidade (só estas duas páginas)
  ipcMain.handle('app:open-legal', (_e, page: unknown) => {
    if (page !== 'terms' && page !== 'privacy') return
    const path = { 'pt-BR': '', en: 'en/', es: 'es/' }[getLocale()]
    return shell.openExternal(`${SITE_URL}/${path}${page}/`)
  })
  // Conta (login com Discord)
  ipcMain.handle('account:state', () => accountState())
  ipcMain.handle('account:sign-in', async (e) => {
    const state = await accountSignIn()
    // Volta o foco para o app depois do navegador
    const win = BrowserWindow.fromWebContents(e.sender)
    if (win && !win.isDestroyed() && state.status === 'signed-in') {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
    return state
  })
  ipcMain.handle('account:cancel', () => accountCancel())
  ipcMain.handle('account:sign-out', () => accountSignOut())
  ipcMain.handle('account:delete', () => accountDelete())
  ipcMain.handle('account:refresh', () => accountRefresh())
  ipcMain.handle('account:billing', (_e, kind: unknown, plan: unknown, interval: unknown) => {
    const client = accountClient()
    if (!client) return { ok: false, error: 'signed_out' }
    return client.openBilling(kind === 'portal' ? 'portal' : 'checkout', plan === 'guild' ? 'guild' : 'pro', interval === 'year' ? 'year' : 'month')
  })
  // Resumo no Discord (Pro)
  ipcMain.handle('discord:get', () => accountClient()?.getDiscordWebhook() ?? { ok: false, error: 'signed_out' })
  ipcMain.handle('discord:set', (_e, url: unknown) =>
    typeof url === 'string' && url.length < 300 ? (accountClient()?.setDiscordWebhook(url) ?? { ok: false, error: 'signed_out' }) : { ok: false, error: 'invalid_url' }
  )
  ipcMain.handle('discord:remove', () => accountClient()?.removeDiscordWebhook() ?? { ok: false, error: 'signed_out' })
  ipcMain.handle('discord:test', () => accountClient()?.postDiscord(t('discordPost.testMessage')) ?? { ok: false, error: 'signed_out' })
  ipcMain.handle('discord:status', () => discordPoster.lastStatus())
  ipcMain.handle('share:discord', (_e, target: ShareTarget) => {
    const label = target.kind === 'pull' ? analyzer.get(target.id)?.encounterName : analyzer.getRun(target.id)?.name
    return label ? discordPoster.send(target, label) : { ok: false, error: 'not_found' }
  })
  ipcMain.handle('share:copy-text', (_e, text: string) => clipboard.writeText(text))
  ipcMain.handle('share:image', (_e, target: ShareTarget, action: 'copy' | 'save') => shareImage(target, action))
  // Exportar CSV/JSON (Pro)
  ipcMain.handle('share:export', (_e, target: unknown, format: unknown) => {
    const tg = target as ShareTarget
    if (!tg || (tg.kind !== 'pull' && tg.kind !== 'run') || typeof tg.id !== 'string') return { ok: false, error: 'invalid_request' }
    return exportReport(tg, format === 'json' ? 'json' : 'csv')
  })

  ipcMain.handle('update:status', () => updateStatus())
  ipcMain.handle('update:check', () => checkForUpdates())
  ipcMain.handle('update:install', () => installUpdate())
}

/** Salva o pull/run como CSV (uma linha por jogador) ou JSON completo. Recurso Pro. */
async function exportReport(target: ShareTarget, format: 'csv' | 'json'): Promise<ApiResult<{ path: string }>> {
  const client = accountClient()
  if (!client || accountState().status !== 'signed-in') return { ok: false, error: 'signed_out' }
  if (!client.isPaid()) return { ok: false, error: 'pro_required' }
  const report = target.kind === 'pull' ? analyzer.get(target.id) : analyzer.getRun(target.id)
  if (!report) return { ok: false, error: 'not_found' }
  const name = 'encounterName' in report ? `${report.encounterName}-${report.attempt}` : report.name
  const content =
    format === 'json'
      ? reportJson(report, target.kind, app.getVersion())
      : reportCsv(
          report,
          target.kind,
          {
            player: t('export.csv.player'),
            damage: t('export.csv.damage'),
            healing: t('export.csv.healing'),
            overhealing: t('export.csv.overhealing'),
            damageTaken: t('export.csv.damageTaken'),
            deaths: t('export.csv.deaths'),
            firstDeaths: t('export.csv.firstDeaths'),
            deathsNoDefensive: t('export.csv.deathsNoDefensive'),
            interrupts: t('export.csv.interrupts'),
            avoidableHits: t('export.csv.avoidableHits'),
            avoidableDamage: t('export.csv.avoidableDamage')
          },
          getLocale() === 'en' ? ',' : ';'
        )
  const opts: Electron.SaveDialogOptions = {
    title: t('export.title'),
    defaultPath: join(app.getPath('documents'), exportFileName(name, report.startedAt, format)),
    filters: [format === 'json' ? { name: 'JSON', extensions: ['json'] } : { name: 'CSV', extensions: ['csv'] }]
  }
  const res = reportWin ? await dialog.showSaveDialog(reportWin, opts) : await dialog.showSaveDialog(opts)
  if (res.canceled || !res.filePath) return { ok: false, error: 'cancelled' }
  try {
    await fsp.writeFile(res.filePath, content, 'utf8')
    return { ok: true, value: { path: res.filePath } }
  } catch {
    return { ok: false, error: 'write_failed' }
  }
}

/** Desenha o cartão do pull/run numa janela fora da tela e copia ou salva o PNG. */
/** Renderiza o cartão de compartilhamento numa janela invisível. */
function renderShareImage(target: ShareTarget): Promise<Electron.NativeImage> {
  const win = new BrowserWindow(cardWindowOptions(webPreferences))
  loadRoute(win, `card?kind=${target.kind}&id=${encodeURIComponent(target.id)}`)
  return renderCard(win)
}

async function shareImage(target: ShareTarget, action: 'copy' | 'save'): Promise<ShareImageResult> {
  const name = target.kind === 'pull' ? analyzer.get(target.id)?.encounterName : analyzer.getRun(target.id)?.name
  if (!name) return { ok: false, message: t('main.notFound') }
  // Na hora de salvar, pergunta antes de gerar (cancelar não custa nada)
  let file: string | undefined
  if (action === 'save') {
    const parent = reportWin ?? undefined
    const opts: Electron.SaveDialogOptions = {
      title: t('main.saveImage'),
      defaultPath: `WoWverlay - ${name.replace(/[\\/:*?"<>|]/g, '')}.png`,
      filters: [{ name: t('main.pngImage'), extensions: ['png'] }]
    }
    const res = parent ? await dialog.showSaveDialog(parent, opts) : await dialog.showSaveDialog(opts)
    if (res.canceled || !res.filePath) return { ok: false }
    file = res.filePath
  }
  try {
    const image = await renderShareImage(target)
    if (image.isEmpty()) return { ok: false, message: t('main.emptyImage') }
    if (file) {
      await fsp.writeFile(file, image.toPNG())
      return { ok: true, path: file }
    }
    clipboard.writeImage(image)
    return { ok: true }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }
}

let notifiedUpdate: string | null = null

function onUpdateStatus(status: ReturnType<typeof updateStatus>): void {
  broadcast('update:status', status)
  if (status.state === 'ready' && status.version !== notifiedUpdate) {
    notifiedUpdate = status.version ?? null
    refreshTrayMenu()
    tray?.displayBalloon({
      iconType: 'info',
      title: t('main.updateReadyTitle', { v: status.version ?? '' }),
      content: t('main.updateReadyText')
    })
  }
}

// ---------- Ciclo de vida ----------

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', openSetupWindow)

  app.whenReady().then(async () => {
    // Idioma: o escolhido nas Configurações, ou o do Windows na primeira execução
    const initial = loadConfig()
    setLocale(initial.language ?? updateConfig({ language: localeFromSystem(app.getLocale()) }).language)
    // Histórico de pulls de sessões anteriores
    analyzer.loadHistory(loadPulls(), loadRuns())
    analyzer.loadSpellNames(loadSpellNames())
    analyzer.onComplete = (report) => {
      savePulls(analyzer.completed())
      saveSpellNames(analyzer.exportSpellNames())
      discordPoster.onPullComplete(report)
    }
    analyzer.onRunComplete = (run) => {
      saveRuns(analyzer.completedRuns())
      discordPoster.onRunComplete(run)
    }
    registerIpc()
    initAccount((state) => broadcast('account:changed', state))
    tray = new Tray(createTrayIcon())
    tray.setToolTip('WoWverlay')
    tray.on('double-click', openSetupWindow)
    refreshTrayMenu()
    startUpdater(onUpdateStatus)

    if (!globalShortcut.register(EDIT_SHORTCUT, () => overlayWin && setEditMode(!editMode))) {
      // ASCII de propósito: o console do Windows (cp850) corrompe acentos
      console.warn(`[wow-overlay] Atalho ${EDIT_SHORTCUT} indisponivel (em uso por outro programa?)`)
    }
    if (!globalShortcut.register(OVERLAY_SHORTCUT, () => watcher && setOverlayEnabled(!loadConfig().overlayEnabled))) {
      console.warn(`[wow-overlay] Atalho ${OVERLAY_SHORTCUT} indisponivel (em uso por outro programa?)`)
    }

    const { wowPath } = loadConfig()
    const v = wowPath ? await validateWowPath(wowPath) : null
    if (v?.ok && v.logsDir) {
      startTracking(v.logsDir)
      syncOverlay()
    } else {
      openSetupWindow()
    }
  })

  // Fechar as janelas não encerra o app enquanto ele lê o log (com o overlay visível ou oculto).
  app.on('window-all-closed', () => {
    if (!watcher) app.quit()
  })

  app.on('will-quit', () => {
    globalShortcut.unregisterAll()
    stopTracking()
    analyzer.flush() // salva a run em aberto (onRunComplete grava runs.json)
  })
}
