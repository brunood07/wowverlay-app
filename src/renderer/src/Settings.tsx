import { useEffect, useState, type CSSProperties } from 'react'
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
import { Brand } from './Brand'
import { formatAgo } from './format'
import { Tabs } from './report/Report'

type SettingsTab = 'general' | 'appearance' | 'widgets'
const TAB_KEY = 'wowverlay.settingsTab'

function loadTab(): SettingsTab {
  try {
    const t = localStorage.getItem(TAB_KEY)
    if (t === 'general' || t === 'appearance' || t === 'widgets') return t
  } catch {
    // armazenamento indisponível: usa a aba padrão
  }
  return 'general'
}

const ANALYSIS_IDS: WidgetId[] = ['pullSummary', 'fightEvents']
const WIDGET_GROUPS: { title: string; hint: string; ids: WidgetId[] }[] = [
  { title: 'Análise', hint: 'o que o jogo não mostra', ids: ANALYSIS_IDS },
  {
    title: 'Medidores',
    hint: 'o jogo já tem; útil se quiser no overlay',
    ids: WIDGET_IDS.filter((id) => !ANALYSIS_IDS.includes(id))
  }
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

  function setTab(t: SettingsTab) {
    setTabState(t)
    try {
      localStorage.setItem(TAB_KEY, t)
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
  const startLabel = busy ? 'Iniciando…' : !running ? 'Iniciar overlay' : 'Aplicar nova pasta'
  const enabledCount = WIDGET_IDS.filter((id) => config.widgets[id].enabled).length
  // Algo a resolver na aba Geral: sem pasta válida, ou addon ausente/desatualizado
  const generalAlert = !validation?.ok || (validation.addon != null && !validation.addon.upToDate)
  // Primeira execução (sem pasta configurada): sempre começa em Geral
  const activeTab: SettingsTab = !config.wowPath && !validation?.ok ? 'general' : tab

  return (
    <main className="settings">
      <header className="settings-header">
        <Brand subtitle="Configurações · as alterações valem na hora" />
        <div className="header-actions">
          {appUpdate?.state === 'ready' && (
            <button className="primary" onClick={() => void window.api.installUpdate()}>
              Atualizar para v{appUpdate.version}
            </button>
          )}
          <button onClick={() => void window.api.openReport()}>Relatório de pulls</button>
          {running && !pathChanged ? (
            <span className="status-pill" title="Lendo o combat log e exibindo o overlay">
              <span className="status-dot" /> Overlay ativo
            </span>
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
          { id: 'general', label: generalAlert ? 'Geral ●' : 'Geral' },
          { id: 'appearance', label: 'Aparência' },
          { id: 'widgets', label: 'Widgets', count: enabledCount }
        ]}
      />

      {activeTab === 'general' && (
        <>
      <section className="card">
        <h2>Pasta do World of Warcraft</h2>
        <div className="path-row">
          <code className="path">{path ?? 'Nenhuma pasta selecionada'}</code>
          <button onClick={choose}>Escolher…</button>
        </div>
        {validation && <p className={validation.ok ? 'ok' : 'error'}>{validation.message}</p>}
        <details className="tips">
          <summary>Como preparar o jogo</summary>
          <ul>
            <li>
              Modo de tela <b>Janela (tela cheia)</b>: em tela cheia exclusiva nenhum overlay aparece.
            </li>
            <li>
              Digite <code>/combatlog</code> no chat a cada sessão para gravar o log.
            </li>
            <li>
              Ative <b>Advanced Combat Logging</b> em Opções › Rede (melhora a atribuição de pets).
            </li>
            <li>
              <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> alterna o modo de edição para mover os widgets.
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

      {running && <Diagnostics status={status} />}

      {appUpdate && <UpdateCard status={appUpdate} />}
        </>
      )}

      {activeTab === 'appearance' && (
      <section className="card">
        <h2>Cor e tamanho</h2>
        <div className="theme-label">
          Cor do app <span className="muted small">escolha a sua classe</span>
        </div>
        <div className="theme-grid" role="radiogroup" aria-label="Cor do app">
          {THEMES.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={config.appearance.theme === t.id}
              className={`theme-swatch ${config.appearance.theme === t.id ? 'active' : ''}`}
              style={{ '--swatch': t.color } as CSSProperties}
              onClick={() => void update({ appearance: { theme: t.id } })}
              title={t.label}
            >
              <span className="swatch-dot" />
              <span className="swatch-label">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="sliders">
          <Slider
            label="Tamanho"
            value={config.appearance.scale}
            min={0.7}
            max={1.5}
            onChange={(scale) => void update({ appearance: { scale } })}
          />
          <Slider
            label="Opacidade"
            value={config.appearance.opacity}
            min={0.3}
            max={1}
            onChange={(opacity) => void update({ appearance: { opacity } })}
          />
        </div>
        <p className="muted small">Tamanho e opacidade valem para os widgets do overlay; a cor vale para todo o app.</p>
      </section>
      )}

      {activeTab === 'widgets' && (
      <section className="card">
        <div className="section-title">
          <h2>
            Widgets <span className="muted small">({enabledCount} visíveis)</span>
          </h2>
          <button className="link" onClick={resetPositions}>
            Restaurar posições
          </button>
        </div>
        {WIDGET_GROUPS.map((g) => (
          <div key={g.title} className="widget-group">
            <h3 className="widget-group-title">
              {g.title} <span className="muted small">{g.hint}</span>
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
    </main>
  )
}

function UpdateCard({ status }: { status: UpdateStatus }) {
  const s = status
  const checked = s.checkedAt ? ` · verificado ${formatAgo(Date.now() - s.checkedAt)}` : ''
  const text: Record<UpdateStatus['state'], string> = {
    disabled: 'Atualização automática só funciona no app instalado.',
    idle: 'Verificação automática ativa.',
    checking: 'Procurando atualizações…',
    none: `Você está na versão mais recente${checked}.`,
    downloading: `Baixando a versão ${s.version} (${s.percent ?? 0}%)…`,
    ready: `Versão ${s.version} baixada. Ela é instalada ao fechar o app, ou agora pelo botão.`,
    error: `Não foi possível verificar${checked}: ${s.message ?? 'erro desconhecido'}`
  }
  const canCheck = s.state === 'idle' || s.state === 'none' || s.state === 'error'

  return (
    <section className="card">
      <h2>
        Atualizações <span className="muted small">versão atual {s.currentVersion}</span>
      </h2>
      <div className="addon-row">
        <p className={s.state === 'error' ? 'error' : s.state === 'ready' ? 'ok' : 'muted small'} style={{ margin: 0 }}>
          {text[s.state]}
        </p>
        {s.state === 'ready' ? (
          <button className="primary" onClick={() => void window.api.installUpdate()}>
            Reiniciar e atualizar
          </button>
        ) : (
          s.state !== 'disabled' && (
            <button disabled={!canCheck} onClick={() => void window.api.checkForUpdates()}>
              {s.state === 'checking' ? 'Verificando…' : 'Verificar agora'}
            </button>
          )
        )}
      </div>
    </section>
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
    ? 'Não instalado'
    : addon.upToDate
      ? `Instalado (v${addon.version})`
      : `Instalado (v${addon.version}), há atualização`
  const label = busy ? 'Instalando…' : !addon?.installed ? 'Instalar addon' : addon.upToDate ? 'Reinstalar' : 'Atualizar addon'

  return (
    <section className="card">
      <h2>Addon: log automático</h2>
      <div className="addon-row">
        <p className="muted small" style={{ margin: 0 }}>
          O WoW desliga o <code>/combatlog</code> ao relogar, trocar de personagem ou dar <code>/reload</code>. O addon{' '}
          <b>WoWverlay Logger</b> religa sozinho ao entrar em dungeon, raide ou cenário, e mantém o log avançado
          ativo. No jogo: <code>/wol</code> mostra o estado, <code>/wol sempre</code> liga também no mundo aberto.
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
    <section className="card">
      <h2>Diagnóstico do log</h2>
      <dl className="diag">
        <dt>Arquivo</dt>
        <dd title={status?.file ?? ''}>{file ?? 'nenhum (digite /combatlog no jogo)'}</dd>
        {status?.replayProgress != null && (
          <>
            <dt>Histórico</dt>
            <dd className="lag-warn">relendo o log… {Math.round(status.replayProgress * 100)}%</dd>
          </>
        )}
        <dt>Última leitura</dt>
        <dd>{status?.lastLineAt ? new Date(status.lastLineAt).toLocaleTimeString() : '—'}</dd>
        <dt>Atraso do WoW</dt>
        <dd className={lagCls}>
          {lag == null ? '—' : `${(lag / 1000).toFixed(1)} s`}
          {lag != null && !recent && <span className="muted small"> (última medição; sem atividade agora)</span>}
        </dd>
        {status?.error && (
          <>
            <dt>Erro</dt>
            <dd className="error">{status.error}</dd>
          </>
        )}
      </dl>
      <p className="muted small">
        O WoW grava o combat log em blocos, então parte do atraso vem do próprio jogo: costuma ser maior quando
        há pouca ação (solo) e menor em grupo/raide.
      </p>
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
            Linhas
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
              Só meu personagem
            </label>
          )}
        </div>
      )}
    </div>
  )
}
