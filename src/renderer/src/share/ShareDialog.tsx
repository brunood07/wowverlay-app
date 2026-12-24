import { useEffect, useMemo, useState } from 'react'
import type { ShareConfig, ShareTarget } from '../../../shared/types'
import { applyShareOptions, loadShareData, shareText, type ShareData } from './data'
import { ShareCard } from './ShareCard'

type Feedback = { ok: boolean; text: string } | null

/** Botão "Compartilhar" do topo do pull/run. */
export function ShareButton({ target }: { target: ShareTarget }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="share-btn" onClick={() => setOpen(true)} title="Copiar texto ou imagem para colar no Discord">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M8 10V2.5M5 5.5l3-3 3 3M3 9v3.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V9" />
        </svg>
        Compartilhar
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

  useEffect(() => {
    void loadShareData(target).then(setRaw)
    void window.api.getConfig().then((c) => setOpts(c.share))
  }, [target.kind, target.id])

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

  async function copyText() {
    await window.api.copyText(text)
    setFeedback({ ok: true, text: 'Texto copiado. Cole no Discord com Ctrl+V.' })
  }

  async function image(action: 'copy' | 'save') {
    setBusy(action)
    setFeedback(null)
    const r = await window.api.shareImage(target, action)
    setBusy(null)
    if (r.ok) setFeedback({ ok: true, text: action === 'copy' ? 'Imagem copiada. Cole no Discord com Ctrl+V.' : `Imagem salva em ${r.path}` })
    else if (r.message) setFeedback({ ok: false, text: `Não foi possível gerar a imagem: ${r.message}` })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal share-modal" role="dialog" aria-label="Compartilhar">
        <header className="modal-header">
          <h2>Compartilhar</h2>
          <button className="link" onClick={onClose} aria-label="Fechar">
            Fechar
          </button>
        </header>

        {!data || !opts ? (
          <p className="muted">Carregando…</p>
        ) : (
          <>
            <div className="share-options">
              <label className="check-row">
                <input type="checkbox" checked={opts.hideNames} onChange={(e) => void setOption({ hideNames: e.target.checked })} />
                <span>
                  Ocultar nomes <span className="muted small">troca por função e número (Tanque 1, Cura 2, DPS 3)</span>
                </span>
              </label>
              {data.kind === 'pull' && (
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={opts.includePrep}
                    onChange={(e) => void setOption({ includePrep: e.target.checked })}
                  />
                  <span>Incluir preparação <span className="muted small">quem estava sem flask ou comida</span></span>
                </label>
              )}
            </div>

            <div className="share-actions">
              <button className="primary" onClick={() => void image('copy')} disabled={busy !== null}>
                {busy === 'copy' ? 'Gerando…' : 'Copiar imagem'}
              </button>
              <button onClick={() => void copyText()} disabled={busy !== null}>
                Copiar texto
              </button>
              <button onClick={() => void image('save')} disabled={busy !== null}>
                {busy === 'save' ? 'Gerando…' : 'Salvar PNG…'}
              </button>
            </div>
            {feedback && <p className={feedback.ok ? 'ok' : 'error'}>{feedback.text}</p>}

            <div className="share-previews">
              <section>
                <h3>Imagem</h3>
                <div className="share-preview-image">
                  <ShareCard data={data} opts={opts} />
                </div>
              </section>
              <section>
                <h3>
                  Texto <span className="muted small">{text.length}/2000 caracteres</span>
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
