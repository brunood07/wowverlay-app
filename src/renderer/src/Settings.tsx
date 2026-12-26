import { useEffect, useState, type CSSProperties } from 'react'
import { getLocale, intlTag, LOCALES, t, type Locale } from '../../shared/i18n'
import { THEMES } from '../../shared/themes'
import type {
  AppConfig,
  Column,
  ConfigPatch,
  LogStatus,
  UpdateStatus,
  WidgetConfig,
  WidgetId,
  WidgetPatch,
  WowValidation
} from '../../shared/types'
import { FIGHT_EVENT_KINDS, WIDGET_IDS } from '../../shared/types'
import { COLUMN_LABEL, DEFAULT_WIDGETS, FIGHT_EVENT_LABEL, ROW_OPTIONS, WIDGET_META } from '../../shared/widgets'
import { AccountCard } from './AccountCard'
import { DiscordCard } from './DiscordCard'
import { FeedbackCard } from './FeedbackCard'
import { LogsCard, ProCard, SystemCard } from './SystemCards'
import { UpdatesTab } from './UpdatesTab'
import { Tabs } from './report/Report'
import { Rich } from './Rich'

type SettingsTab = 'general' | 'appearance' | 'widgets' | 'updates' | 'feedback'
const TAB_KEY = 'wowverlay.settingsTab'

function loadTab(): SettingsTab {
  try {
    const v = localStorage.getItem(TAB_KEY)
    if (v === 'general' || v === 'appearance' || v === 'widgets' || v === 'updates' || v === 'feedback') return v
  } catch {
    // armazenamento indisponível: usa a aba padrão
  }
  return 'general'
}

const ANALYSIS_IDS: WidgetId[] = ['pullSummary', 'fightEvents']
const WIDGET_GROUPS: { key: 'analysis' | 'meters'; ids: WidgetId[] }[] = [
  { key: 'analysis', ids: ANALYSIS_IDS },
  { key: 'meters', ids: WIDGET_IDS.filter((id) => !ANALYSIS_IDS.includes(id)) }
]

export function Settings() {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [running, setRunning] = useState(false)
  const [path, setPath] = useState<string | null>(null)
  const [validation, setValidation] = useState<WowValidation | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<LogStatus | null>(null)
  const [tab, setTabState] = useState<SettingsTab>(loadTab)
  const [appUpdate, setAppUpdate] = useState<UpdateStatus | null>(null)

  function setTab(next: SettingsTab) {
    setTabState(next)
    try {
      localStorage.setItem(TAB_KEY, next)
    } catch {
      // ignora: lembrar a aba é só conveniência
    }
  }

  async function validate(p: string) {
    setValidation(await window.api.validateWowPath(p))
  }

  useEffect(() => {
    void window.api.getConfig().then((cfg) => {
      setConfig(cfg)
      if (cfg.wowPath) {
        setPath(cfg.wowPath)
        void validate(cfg.wowPath)
      }
    })
    void window.api.getState().then((s) => setRunning(s.overlayRunning))
    void window.api.getUpdateStatus().then(setAppUpdate)
    const offs = [
      window.api.onConfigChanged(setConfig),
      window.api.onLogStatus(setStatus),
      window.api.onUpdateStatus(setAppUpdate)
    ]
    return () => offs.forEach((off) => off())
  }, [])

  if (!config) return null

  async function update(patch: ConfigPatch) {
    setConfig(await window.api.updateConfig(patch))
  }

  function updateWidget(id: WidgetId, patch: WidgetPatch) {
    void update({ widgets: { [id]: patch } })
  }

  async function choose() {
    const p = await window.api.chooseWowFolder()
    if (!p) return
    setPath(p)
    await validate(p)
  }

  async function start() {
    if (!path) return
    setBusy(true)
    const v = await window.api.startOverlay(path)
    setValidation(v)
    if (v.ok) setRunning(true)
    setBusy(false)
  }

  function resetPositions() {
    const widgets: ConfigPatch['widgets'] = {}
    for (const id of WIDGET_IDS) widgets[id] = { x: DEFAULT_WIDGETS[id].x, y: DEFAULT_WIDGETS[id].y }
    void update({ widgets })
  }

  const pathChanged = path !== config.wowPath
  const startLabel = busy ? t('settings.starting') : !running ? t('settings.start') : t('settings.applyFolder')
  const enabledCount = WIDGET_IDS.filter((id) => config.widgets[id].enabled).length
  // Algo a resolver na aba Geral: sem pasta válida, ou addon ausente/desatualizado
  const generalAlert = !validation?.ok || (validation.addon != null && !validation.addon.upToDate)
  // Primeira execução (sem pasta configurada): sempre começa em Geral
  const activeTab: SettingsTab = !config.wowPath && !validation?.ok ? 'general' : tab

  return (
    <main className="settings">
      <header className="settings-header">
        <div>
          <h1>{t('settings.title')}</h1>
          <p className="muted small settings-sub">{t('settings.subtitle')}</p>
        </div>
        <div className="header-actions">
          <button onClick={() => void window.api.openReport()}>{t('settings.openReport')}</button>
          {running && !pathChanged ? (
            <button
              role="switch"
              aria-checked={config.overlayEnabled}
              className={`status-pill ${config.overlayEnabled ? '' : 'off'}`}
              title={config.overlayEnabled ? t('settings.overlayOnHint') : t('settings.overlayOffHint')}
              onClick={() => void update({ overlayEnabled: !config.overlayEnabled })}
            >
              <span className="status-dot" /> {config.overlayEnabled ? t('settings.overlayOn') : t('settings.overlayOff')}
            </button>
          ) : (
            <button className="primary" disabled={!validation?.ok || busy} onClick={start}>
              {startLabel}
            </button>
          )}
        </div>
      </header>

      <Tabs
        active={activeTab}
        onChange={setTab}
        tabs={[
          { id: 'general', label: t('settings.tabs.general') + (generalAlert ? ' ●' : '') },
          { id: 'appearance', label: t('settings.tabs.appearance') },
          { id: 'widgets', label: t('settings.tabs.widgets'), count: enabledCount },
          { id: 'updates', label: t('settings.tabs.updates') + (appUpdate?.state === 'ready' ? ' ●' : '') },
          { id: 'feedback', label: t('settings.tabs.feedback') }
        ]}
      />

      {activeTab === 'general' && (
        <>
      <section className="card">
        <h2>{t('settings.folder.title')}</h2>
        <div className="path-row">
          <code className="path">{path ?? t('settings.folder.none')}</code>
          <button onClick={choose}>{t('settings.folder.choose')}</button>
        </div>
        {validation && <p className={validation.ok ? 'ok' : 'error'}>{validation.message}</p>}
        <details className="tips">
          <summary>{t('settings.tips.title')}</summary>
          <ul>
            <li>
              <Rich text={t('settings.tips.windowed')} />
            </li>
            <li>
              <Rich text={t('settings.tips.combatlog')} />
            </li>
            <li>
              <Rich text={t('settings.tips.advanced')} />
            </li>
            <li>
              <Rich text={t('settings.tips.shortcuts')} />
            </li>
          </ul>
        </details>
      </section>

      {validation?.ok && path && (
        <AddonCard
          path={path}
          validation={validation}
          onInstalled={() => void validate(path)}
        />
      )}

      {running && <LogsCard config={config} update={update} />}

      <SystemCard />

      <AccountCard />

      <DiscordCard cfg={config} update={(p) => void update(p)} />

      <ProCard />

      {running && <Diagnostics status={status} />}
        </>
      )}

      {activeTab === 'appearance' && (
      <>
      <LanguageCard value={config.language ?? getLocale()} onChange={(language) => void update({ language })} />
      <section className="card">
        <h2>{t('settings.appearance.title')}</h2>
        <div className="theme-label">
          {t('settings.appearance.color')} <span className="muted small">{t('settings.appearance.colorHint')}</span>
        </div>
        <div className="theme-grid" role="radiogroup" aria-label={t('settings.appearance.color')}>
          {THEMES.map((th) => (
            <button
              key={th.id}
              role="radio"
              aria-checked={config.appearance.theme === th.id}
              className={`theme-swatch ${config.appearance.theme === th.id ? 'active' : ''}`}
              style={{ '--swatch': th.color } as CSSProperties}
              onClick={() => void update({ appearance: { theme: th.id } })}
              title={th.label}
            >
              <span className="swatch-dot" />
              <span className="swatch-label">{th.label}</span>
            </button>
          ))}
        </div>
        <div className="sliders">
          <Slider
            label={t('settings.appearance.size')}
            value={config.appearance.scale}
            min={0.7}
            max={1.5}
            onChange={(scale) => void update({ appearance: { scale } })}
          />
          <Slider
            label={t('settings.appearance.opacity')}
            value={config.appearance.opacity}
            min={0.3}
            max={1}
            onChange={(opacity) => void update({ appearance: { opacity } })}
          />
        </div>
        <p className="muted small">{t('settings.appearance.note')}</p>
      </section>
      </>
      )}

      {activeTab === 'widgets' && (
      <section className="card">
        <div className="section-title">
          <h2>
            {t('settings.widgets.title')} <span className="muted small">{t('settings.widgets.visible', { n: enabledCount })}</span>
          </h2>
          <button className="link" onClick={resetPositions}>
            {t('settings.widgets.reset')}
          </button>
        </div>
        {WIDGET_GROUPS.map((g) => (
          <div key={g.key} className="widget-group">
            <h3 className="widget-group-title">
              {t(`settings.widgets.${g.key}`)} <span className="muted small">{t(`settings.widgets.${g.key}Hint`)}</span>
            </h3>
            <div className="widget-list">
              {g.ids.map((id) => (
                <WidgetCard key={id} id={id} cfg={config.widgets[id]} onChange={(p) => updateWidget(id, p)} />
              ))}
            </div>
          </div>
        ))}
      </section>
      )}

      {activeTab === 'updates' && <UpdatesTab status={appUpdate} />}

      {activeTab === 'feedback' && <FeedbackCard />}
    </main>
  )
}

function AddonCard({
  path,
  validation,
  onInstalled
}: {
  path: string
  validation: WowValidation
  onInstalled: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const addon = validation.addon

  async function install() {
    setBusy(true)
    const r = await window.api.installAddon(path)
    setMessage({ ok: r.ok, text: r.message })
    setBusy(false)
    if (r.ok) onInstalled()
  }

  const state = !addon?.installed
    ? t('settings.addon.notInstalled')
    : addon.upToDate
      ? t('settings.addon.installed', { v: addon.version ?? '' })
      : t('settings.addon.outdated', { v: addon.version ?? '' })
  const label = busy
    ? t('settings.addon.installing')
    : !addon?.installed
      ? t('settings.addon.install')
      : addon.upToDate
        ? t('settings.addon.reinstall')
        : t('settings.addon.update')

  return (
    <section className="card">
      <h2>{t('settings.addon.title')}</h2>
      <div className="addon-row">
        <p className="muted small" style={{ margin: 0 }}>
          <Rich text={t('settings.addon.text')} />
        </p>
        <button className={addon?.installed && addon.upToDate ? '' : 'primary'} disabled={busy} onClick={install}>
          {label}
        </button>
      </div>
      <p className={addon?.installed ? 'ok' : 'muted small'}>{state}</p>
      {message && <p className={message.ok ? 'ok' : 'error'}>{message.text}</p>}
    </section>
  )
}

function Diagnostics({ status }: { status: LogStatus | null }) {
  const file = status?.file?.split(/[\\/]/).pop()
  const lag = status?.lagMs
  const recent = status?.lastLineAt ? Date.now() - status.lastLineAt < 15000 : false
  const lagCls = lag == null ? '' : lag < 1500 ? 'lag-ok' : lag < 4000 ? 'lag-warn' : 'lag-bad'
  return (
    <details className="card diag-card" open={!!status?.error || !file}>
      <summary>
        <h2>{t('settings.diag.title')}</h2>
        <span className="muted small">{status?.error ? t('settings.diag.error') : file ? t('settings.diag.ok') : t('settings.diag.none')}</span>
      </summary>
      <dl className="diag">
        <dt>{t('settings.diag.file')}</dt>
        <dd title={status?.file ?? ''}>{file ?? t('settings.diag.noFile')}</dd>
        {status?.replayProgress != null && (
          <>
            <dt>{t('settings.diag.history')}</dt>
            <dd className="lag-warn">{t('settings.diag.replaying', { pct: Math.round(status.replayProgress * 100) })}</dd>
          </>
        )}
        <dt>{t('settings.diag.lastRead')}</dt>
        <dd>{status?.lastLineAt ? new Date(status.lastLineAt).toLocaleTimeString() : '—'}</dd>
        <dt>{t('settings.diag.lag')}</dt>
        <dd className={lagCls}>
          {lag == null ? '—' : `${(lag / 1000).toLocaleString(intlTag(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`}
          {lag != null && !recent && <span className="muted small"> {t('settings.diag.lastMeasure')}</span>}
        </dd>
        {status?.error && (
          <>
            <dt>{t('settings.diag.errorLabel')}</dt>
            <dd className="error">{status.error}</dd>
          </>
        )}
      </dl>
      <p className="muted small">{t('settings.diag.note')}</p>
    </details>
  )
}

function LanguageCard({ value, onChange }: { value: Locale; onChange: (l: Locale) => void }) {
  return (
    <section className="card">
      <h2>{t('settings.language.title')}</h2>
      <div className="language-row" role="radiogroup" aria-label={t('settings.language.title')}>
        {LOCALES.map((l) => (
          <button
            key={l.id}
            role="radio"
            aria-checked={value === l.id}
            className={`language-option ${value === l.id ? 'active' : ''}`}
            onClick={() => value !== l.id && onChange(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>
      <p className="muted small">{t('settings.language.note')}</p>
    </section>
  )
}

function Slider(props: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="slider">
      <span>{props.label}</span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={0.05}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <span className="slider-value">{Math.round(props.value * 100)}%</span>
    </label>
  )
}

function columnLabel(id: WidgetId, c: Column): string {
  if (c === 'perSecond' && WIDGET_META[id].rateLabel) return WIDGET_META[id].rateLabel!
  return COLUMN_LABEL[c]
}

function WidgetCard({ id, cfg, onChange }: { id: WidgetId; cfg: WidgetConfig; onChange: (p: WidgetPatch) => void }) {
  const meta = WIDGET_META[id]
  return (
    <div className={`widget-card ${cfg.enabled ? 'on' : ''}`}>
      <label className="widget-toggle">
        <input type="checkbox" checked={cfg.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} />
        <div>
          <b>{meta.label}</b>
          <span className="muted small">{meta.description}</span>
        </div>
      </label>

      {cfg.enabled && (
        <div className="widget-options">
          <label className="select">
            {t('settings.widgets.rows')}
            <select value={cfg.maxRows} onChange={(e) => onChange({ maxRows: Number(e.target.value) })}>
              {ROW_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {meta.columns.map((c) => (
            <label key={c} className="chip">
              <input
                type="checkbox"
                checked={cfg.columns[c]}
                onChange={(e) => onChange({ columns: { [c]: e.target.checked } })}
              />
              {columnLabel(id, c)}
            </label>
          ))}
          {meta.kind === 'events' &&
            FIGHT_EVENT_KINDS.map((k) => (
              <label key={k} className="chip">
                <input
                  type="checkbox"
                  checked={cfg.categories[k]}
                  onChange={(e) => onChange({ categories: { [k]: e.target.checked } })}
                />
                {FIGHT_EVENT_LABEL[k].option}
              </label>
            ))}
          {meta.supportsOnlyMe && (
            <label className="chip">
              <input type="checkbox" checked={cfg.onlyMe} onChange={(e) => onChange({ onlyMe: e.target.checked })} />
              {t('settings.widgets.onlyMe')}
            </label>
          )}
        </div>
      )}
    </div>
  )
}
