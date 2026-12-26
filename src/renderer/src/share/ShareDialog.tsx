import { t } from '../../../shared/i18n'
import { useEffect, useMemo, useState } from 'react'
import type { ShareConfig, ShareTarget } from '../../../shared/types'
import { applyShareOptions, loadShareData, shareText, type ShareData } from './data'
import { ShareCard } from './ShareCard'
import { apiError } from '../DiscordCard'

type Feedback = { ok: boolean; text: string } | null

/** Botão "Compartilhar" do topo do pull/run. */
export function ShareButton({ target }: { target: ShareTarget }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="share-btn" onClick={() => setOpen(true)} title={t('share.buttonHint')}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M8 10V2.5M5 5.5l3-3 3 3M3 9v3.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V9" />
        </svg>
        {t('share.button')}
      </button>
      {open && <ShareDialog target={target} onClose={() => setOpen(false)} />}
    </>
  )
}

function ShareDialog({ target, onClose }: { target: ShareTarget; onClose: () => void }) {
  const [raw, setRaw] = useState<ShareData | null>(null)
  const [opts, setOpts] = useState<ShareConfig | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)

  // Pro com canal conectado: mostra "Enviar ao Discord"
  const [discordName, setDiscordName] = useState<string | null>(null)
  // Exportar: visível com contas ligadas; liberado só no Pro
  const [account, setAccount] = useState<{ on: boolean; paid: boolean; signedIn: boolean }>({ on: false, paid: false, signedIn: false })

  useEffect(() => {
    void loadShareData(target).then(setRaw)
    void window.api.getConfig().then((c) => setOpts(c.share))
  }, [target.kind, target.id])

  useEffect(() => {
    void window.api.getAccount().then(async (a) => {
      const paid = a.status === 'signed-in' && (a.user?.plan === 'pro' || a.user?.plan === 'guild')
      setAccount({ on: a.enabled, paid, signedIn: a.status === 'signed-in' })
      if (!paid) return
      const r = await window.api.getDiscordWebhook()
      if (r.ok && r.value.configured) setDiscordName(r.value.name ?? 'Discord')
    })
  }, [])

  async function sendDiscord() {
    setBusy('discord')
    setFeedback(null)
    const r = await window.api.shareToDiscord(target)
    setBusy(null)
    setFeedback(r.ok ? { ok: true, text: t('share.discordSent', { name: discordName ?? 'Discord' }) } : { ok: false, text: apiError(r.error) })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const data = useMemo(() => (raw && opts ? applyShareOptions(raw, opts) : null), [raw, opts])
  const text = useMemo(() => (data && opts ? shareText(data, opts) : ''), [data, opts])

  async function setOption(patch: Partial<ShareConfig>) {
    setFeedback(null)
    const cfg = await window.api.updateConfig({ share: patch })
    setOpts(cfg.share)
  }

  async function exportAs(format: 'csv' | 'json') {
    if (!account.paid) {
      // Grátis: leva à assinatura (ou pede o login primeiro)
      if (account.signedIn) void window.api.openBilling('checkout', 'pro')
      else setFeedback({ ok: false, text: apiError('signed_out') })
      return
    }
    setBusy(format)
    setFeedback(null)
    const r = await window.api.exportReport(target, format)
    setBusy(null)
    if (r.ok) setFeedback({ ok: true, text: t('share.exported', { path: r.value.path }) })
    else if (r.error !== 'cancelled') setFeedback({ ok: false, text: apiError(r.error) })
  }

  async function copyText() {
    await window.api.copyText(text)
    setFeedback({ ok: true, text: t('share.textCopied') })
  }

  async function image(action: 'copy' | 'save') {
    setBusy(action)
    setFeedback(null)
    const r = await window.api.shareImage(target, action)
    setBusy(null)
    if (r.ok) setFeedback({ ok: true, text: action === 'copy' ? t('share.imageCopied') : t('share.imageSaved', { path: r.path ?? '' }) })
    else if (r.message) setFeedback({ ok: false, text: t('share.imageError', { message: r.message }) })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal share-modal" role="dialog" aria-label={t('share.button')}>
        <header className="modal-header">
          <h2>{t('share.button')}</h2>
          <button className="icon-close" onClick={onClose} aria-label={t('share.close')} title={t('share.close')}>
            ✕
          </button>
        </header>

        {!data || !opts ? (
          <p className="muted">{t('common.loading')}</p>
        ) : (
          <>
            <div className="share-options">
              <label className="check-row">
                <input type="checkbox" checked={opts.hideNames} onChange={(e) => void setOption({ hideNames: e.target.checked })} />
                <span>
                  {t('share.hideNames')} <span className="muted small">{t('share.hideNamesHint')}</span>
                </span>
              </label>
              {raw?.kind === 'pull' && raw.note && (
                <label className="check-row">
                  <input type="checkbox" checked={opts.includeNote} onChange={(e) => void setOption({ includeNote: e.target.checked })} />
                  <span>
                    {t('share.includeNote')} <span className="muted small">{t('share.includeNoteHint')}</span>
                  </span>
                </label>
              )}
              {data.kind === 'pull' && (
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={opts.includePrep}
                    onChange={(e) => void setOption({ includePrep: e.target.checked })}
                  />
                  <span>{t('share.includePrep')} <span className="muted small">{t('share.includePrepHint')}</span></span>
                </label>
              )}
            </div>

            <div className="share-actions">
              <button className="primary" onClick={() => void image('copy')} disabled={busy !== null}>
                {busy === 'copy' ? t('share.generating') : t('share.copyImage')}
              </button>
              <button onClick={() => void copyText()} disabled={busy !== null}>
                {t('share.copyText')}
              </button>
              <button onClick={() => void image('save')} disabled={busy !== null}>
                {busy === 'save' ? t('share.generating') : t('share.savePng')}
              </button>
              {discordName && (
                <button className="discord" onClick={() => void sendDiscord()} disabled={busy !== null} title={discordName}>
                  {busy === 'discord' ? t('share.generating') : t('share.sendDiscord')}
                </button>
              )}
            </div>
            {account.on && (
              <div className="share-actions share-export">
                <button onClick={() => void exportAs('csv')} disabled={busy !== null} title={account.paid ? undefined : t('share.exportPro')}>
                  {t('share.exportCsv')}
                  {!account.paid && <span className="pro-tag">Pro</span>}
                </button>
                <button onClick={() => void exportAs('json')} disabled={busy !== null} title={account.paid ? undefined : t('share.exportPro')}>
                  {t('share.exportJson')}
                  {!account.paid && <span className="pro-tag">Pro</span>}
                </button>
              </div>
            )}
            {account.on && !account.paid && (
              <p className="share-upsell small">
                {t('share.upsell')}{' '}
                <button className="link" onClick={() => void (account.signedIn ? window.api.openBilling('checkout', 'pro') : window.api.openSettings())}>
                  {t('share.upsellButton')}
                </button>
              </p>
            )}
            {feedback && <p className={feedback.ok ? 'ok' : 'error'}>{feedback.text}</p>}

            <div className="share-previews">
              <section>
                <h3>{t('share.image')}</h3>
                <div className="share-preview-image">
                  <ShareCard data={data} opts={opts} />
                </div>
              </section>
              <section>
                <h3>
                  {t('share.text')} <span className="muted small">{t('share.chars', { n: text.length })}</span>
                </h3>
                <pre className="share-preview-text">{text}</pre>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
