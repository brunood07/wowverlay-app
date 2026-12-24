import { useEffect, useState } from 'react'
import { formatTime, t, tMaybe } from '../../shared/i18n'
import type { AccountState, AppConfig, ConfigPatch, DiscordPostStatus, DiscordWebhookInfo } from '../../shared/types'
import { Rich } from './Rich'

/** Mensagem de erro da API (código curto) já traduzida. */
export function apiError(code: string): string {
  return tMaybe(`apiErrors.${code}`) ?? t('apiErrors.generic', { code })
}

const isPaid = (a: AccountState | null) => a?.user?.plan === 'pro' || a?.user?.plan === 'guild'

/** Recurso Pro: resumo do pull/run no canal do Discord, automático ou manual. */
export function DiscordCard({ cfg, update }: { cfg: AppConfig; update: (patch: ConfigPatch) => void }) {
  const [account, setAccount] = useState<AccountState | null>(null)
  const [hook, setHook] = useState<DiscordWebhookInfo | null>(null)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [last, setLast] = useState<DiscordPostStatus | null>(null)

  useEffect(() => {
    void window.api.getAccount().then(setAccount)
    void window.api.getDiscordStatus().then(setLast)
    const off1 = window.api.onAccountChanged(setAccount)
    const off2 = window.api.onDiscordStatus(setLast)
    return () => {
      off1()
      off2()
    }
  }, [])

  const paid = isPaid(account)
  useEffect(() => {
    if (!paid) return
    void window.api.getDiscordWebhook().then((r) => r.ok && setHook(r.value))
  }, [paid])

  if (!account?.enabled || account.status !== 'signed-in') return null

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      const r = await window.api.setDiscordWebhook(url.trim())
      if (r.ok) {
        setHook(r.value)
        setUrl('')
        setMsg({ ok: true, text: t('discordPost.saved') })
      } else setMsg({ ok: false, text: apiError(r.error) })
    })

  const test = () =>
    run(async () => {
      const r = await window.api.testDiscord()
      setMsg(r.ok ? { ok: true, text: t('discordPost.testSent') } : { ok: false, text: apiError(r.error) })
      if (!r.ok && r.error === 'webhook_gone') setHook({ configured: false, name: null })
    })

  const remove = () =>
    run(async () => {
      const r = await window.api.removeDiscordWebhook()
      if (r.ok) setHook({ configured: false, name: null })
      else setMsg({ ok: false, text: apiError(r.error) })
    })

  const auto = cfg.discordAuto

  return (
    <section className="card discord-card">
      <h2>
        {t('discordPost.title')} <span className="pro-badge">Pro</span>
      </h2>

      {!paid ? (
        <div className="addon-row">
          <p className="muted small" style={{ margin: 0 }}>
            {t('discordPost.locked')}
          </p>
          <button className="primary" onClick={() => void window.api.openBilling('checkout', 'pro')}>
            {t('account.subscribePro')}
          </button>
        </div>
      ) : !hook ? (
        <p className="muted small">{t('common.loading')}</p>
      ) : !hook.configured ? (
        <>
          <p className="muted small" style={{ marginTop: 0 }}>
            <Rich text={t('discordPost.howTo')} />
          </p>
          <div className="path-row">
            <input
              className="webhook-input"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://discord.com/api/webhooks/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button className="primary" disabled={busy || !url.trim()} onClick={() => void save()}>
              {t('discordPost.connect')}
            </button>
          </div>
          <p className="muted small">{t('discordPost.privacy')}</p>
        </>
      ) : (
        <>
          <div className="addon-row">
            <p style={{ margin: 0 }}>
              <Rich text={t('discordPost.connected', { name: hook.name ?? 'Webhook' })} />
            </p>
            <div className="account-actions">
              <button disabled={busy} onClick={() => void test()}>
                {t('discordPost.test')}
              </button>
              <button className="link danger" disabled={busy} onClick={() => void remove()}>
                {t('discordPost.remove')}
              </button>
            </div>
          </div>

          <label className="check-row" style={{ marginTop: 12 }}>
            <input type="checkbox" checked={auto.enabled} onChange={(e) => update({ discordAuto: { enabled: e.target.checked } })} />
            <span>
              {t('discordPost.auto')} <span className="muted small">{t('discordPost.autoHint')}</span>
            </span>
          </label>
          {auto.enabled && (
            <div className="discord-auto">
              <label className="select" style={{ alignSelf: 'flex-start' }}>
                {t('discordPost.pulls')}
                <select value={auto.pulls} onChange={(e) => update({ discordAuto: { pulls: e.target.value as typeof auto.pulls } })}>
                  <option value="all">{t('discordPost.pullsAll')}</option>
                  <option value="kills">{t('discordPost.pullsKills')}</option>
                  <option value="none">{t('discordPost.pullsNone')}</option>
                </select>
              </label>
              <label className="check-row">
                <input type="checkbox" checked={auto.runs} onChange={(e) => update({ discordAuto: { runs: e.target.checked } })} />
                <span>{t('discordPost.runs')}</span>
              </label>
              <p className="muted small" style={{ margin: 0 }}>
                {t('discordPost.usesShare')}
              </p>
            </div>
          )}
        </>
      )}

      {msg && <p className={`small ${msg.ok ? 'ok' : 'error'}`} style={{ margin: '10px 0 0' }}>{msg.text}</p>}
      {paid && last && (
        <p className={`small ${last.ok ? 'muted' : 'error'}`} style={{ margin: '8px 0 0' }}>
          {last.ok
            ? t('discordPost.lastOk', { label: last.label, time: formatTime(last.at) })
            : t('discordPost.lastFail', { label: last.label, time: formatTime(last.at), error: apiError(last.error ?? 'generic') })}
        </p>
      )}
    </section>
  )
}
