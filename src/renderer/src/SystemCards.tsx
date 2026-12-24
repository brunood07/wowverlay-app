import { useEffect, useState } from 'react'
import type { AppConfig, ConfigPatch, LaunchAtLogin, LogsInfo } from '../../shared/types'
import { LOG_CLEANUP_DAYS } from '../../shared/widgets'

export function formatBytes(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1).replace('.', ',')} GB`
  if (n >= 1024 ** 2) return `${Math.round(n / 1024 ** 2)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

/** Iniciar com o Windows e atalhos. */
export function SystemCard() {
  const [login, setLogin] = useState<LaunchAtLogin | null>(null)

  useEffect(() => {
    void window.api.getLaunchAtLogin().then(setLogin)
  }, [])

  return (
    <section className="card">
      <h2>Sistema</h2>
      <label className={`check-row ${login?.available ? '' : 'disabled'}`}>
        <input
          type="checkbox"
          checked={login?.enabled ?? false}
          disabled={!login?.available}
          onChange={async (e) => setLogin(await window.api.setLaunchAtLogin(e.target.checked))}
        />
        <span>
          Iniciar com o Windows
          <span className="muted small">
            {login?.available
              ? ' abre direto na bandeja, já lendo o log'
              : ' disponível só no app instalado'}
          </span>
        </span>
      </label>
      <ul className="shortcut-list muted small">
        <li>
          <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd> mostra ou oculta o overlay
        </li>
        <li>
          <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> liga o modo de edição para mover os widgets
        </li>
      </ul>
    </section>
  )
}

/** Tamanho da pasta Logs e limpeza dos arquivos antigos (vão para a Lixeira). */
export function LogsCard({ config, update }: { config: AppConfig; update: (p: ConfigPatch) => Promise<void> }) {
  const { days, auto } = config.logCleanup
  const [info, setInfo] = useState<LogsInfo | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function refresh() {
    setInfo(await window.api.getLogsInfo(days))
  }

  useEffect(() => {
    void refresh()
  }, [days])

  async function clean() {
    setBusy(true)
    const r = await window.api.cleanupLogs(days)
    setBusy(false)
    if (!r) return
    setMessage(
      r.failed > 0
        ? { ok: false, text: `${r.removed} arquivos foram para a Lixeira; ${r.failed} não puderam ser movidos (em uso ou sem permissão).` }
        : { ok: true, text: `${r.removed} ${r.removed === 1 ? 'arquivo foi' : 'arquivos foram'} para a Lixeira (${formatBytes(r.bytes)}).` }
    )
    void refresh()
  }

  if (!info) return null

  return (
    <section className="card">
      <h2>
        Logs do combate{' '}
        <span className="muted small">
          {info.files} {info.files === 1 ? 'arquivo' : 'arquivos'} · {formatBytes(info.totalBytes)}
        </span>
      </h2>
      <p className="muted small" style={{ marginTop: 0 }}>
        O WoW cria um arquivo por sessão e nunca apaga nenhum. O histórico do app não depende deles: os pulls e runs
        ficam salvos à parte. O log atual e os das últimas 24 horas nunca são mexidos.
      </p>
      <div className="logs-row">
        <label className="select">
          Mais antigos que
          <select
            value={days}
            onChange={(e) => {
              setMessage(null)
              void update({ logCleanup: { days: Number(e.target.value) } })
            }}
          >
            {LOG_CLEANUP_DAYS.map((d) => (
              <option key={d} value={d}>
                {d} dias
              </option>
            ))}
          </select>
        </label>
        <button disabled={busy || info.oldFiles === 0} onClick={clean}>
          {busy
            ? 'Movendo…'
            : info.oldFiles === 0
              ? 'Nada para limpar'
              : `Mover ${info.oldFiles} para a Lixeira (${formatBytes(info.oldBytes)})`}
        </button>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={auto} onChange={(e) => void update({ logCleanup: { auto: e.target.checked } })} />
        <span>Limpar automaticamente ao abrir o app</span>
      </label>
      {message && <p className={message.ok ? 'ok' : 'error'}>{message.text}</p>}
    </section>
  )
}
