import { useEffect, useState } from 'react'
import type { AppConfig, ConfigPatch, LaunchAtLogin, LogsInfo } from '../../shared/types'
import { formatInt, intlTag, t, tn } from '../../shared/i18n'
import { LOG_CLEANUP_DAYS } from '../../shared/widgets'
import { Rich } from './Rich'

export function formatBytes(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toLocaleString(intlTag(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} GB`
  if (n >= 1024 ** 2) return `${formatInt(Math.round(n / 1024 ** 2))} MB`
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
      <h2>{t('system.title')}</h2>
      <label className={`check-row ${login?.available ? '' : 'disabled'}`}>
        <input
          type="checkbox"
          checked={login?.enabled ?? false}
          disabled={!login?.available}
          onChange={async (e) => setLogin(await window.api.setLaunchAtLogin(e.target.checked))}
        />
        <span>
          {t('system.launchAtLogin')}
          <span className="muted small"> {login?.available ? t('system.launchHint') : t('system.launchUnavailable')}</span>
        </span>
      </label>
      <ul className="shortcut-list muted small">
        <li>
          <Rich text={t('system.shortcutOverlay')} />
        </li>
        <li>
          <Rich text={t('system.shortcutEdit')} />
        </li>
      </ul>
    </section>
  )
}

/** WoWverlay Pro (em breve): leva para a seção do site com os planos e a lista de espera. */
export function ProCard() {
  const [accounts, setAccounts] = useState(false)
  useEffect(() => {
    void window.api.getAccount().then((a) => setAccounts(a.enabled))
    // As contas podem abrir com o app já aberto
    return window.api.onAccountChanged((a) => setAccounts(a.enabled))
  }, [])
  // Com contas ativas, assinar fica no cartão da conta
  if (accounts) return null
  return (
    <section className="card pro-card">
      <div className="addon-row">
        <div>
          <h2>
            {t('pro.title')} <span className="pro-badge">{t('pro.badge')}</span>
          </h2>
          <p className="muted small" style={{ margin: 0 }}>
            {t('pro.text')}
          </p>
        </div>
        <button onClick={() => void window.api.openPro()}>{t('pro.button')}</button>
      </div>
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
        ? { ok: false, text: t('logs.partial', { removed: r.removed, failed: r.failed }) }
        : { ok: true, text: tn('logs.moved', r.removed, { size: formatBytes(r.bytes) }) }
    )
    void refresh()
  }

  if (!info) return null

  return (
    <section className="card">
      <h2>
        {t('logs.title')}{' '}
        <span className="muted small">
          {tn('logs.files', info.files)} · {formatBytes(info.totalBytes)}
        </span>
      </h2>
      <p className="muted small" style={{ marginTop: 0 }}>
        {t('logs.text')}
      </p>
      <div className="logs-row">
        <label className="select">
          {t('logs.olderThan')}
          <select
            value={days}
            onChange={(e) => {
              setMessage(null)
              void update({ logCleanup: { days: Number(e.target.value) } })
            }}
          >
            {LOG_CLEANUP_DAYS.map((d) => (
              <option key={d} value={d}>
                {t('logs.days', { n: d })}
              </option>
            ))}
          </select>
        </label>
        <button disabled={busy || info.oldFiles === 0} onClick={clean}>
          {busy
            ? t('logs.moving')
            : info.oldFiles === 0
              ? t('logs.nothing')
              : t('logs.move', { n: info.oldFiles, size: formatBytes(info.oldBytes) })}
        </button>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={auto} onChange={(e) => void update({ logCleanup: { auto: e.target.checked } })} />
        <span>{t('logs.auto')}</span>
      </label>
      {message && <p className={message.ok ? 'ok' : 'error'}>{message.text}</p>}
    </section>
  )
}
