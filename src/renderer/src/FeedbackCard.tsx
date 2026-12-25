import { useState } from 'react'
import { t } from '../../shared/i18n'
import type { FeedbackInput } from '../../shared/types'
import { apiError } from './DiscordCard'

const MIN = 10
const MAX = 4000

/** Sugestões e relatos de bug: vão para o backoffice (com ou sem conta). */
export function FeedbackCard() {
  const [kind, setKind] = useState<FeedbackInput['kind']>('idea')
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [diag, setDiag] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const size = message.trim().length
  const needsContact = kind === 'request'
  const send = async () => {
    if (size < MIN) {
      setMsg({ ok: false, text: t('feedback.tooShort', { n: MIN }) })
      return
    }
    if (needsContact && contact.trim().length < 3) {
      setMsg({ ok: false, text: t('feedback.contactRequired') })
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      const r = await window.api.sendFeedback({
        kind,
        message: message.trim(),
        contact: contact.trim() || undefined,
        includeDiagnostics: kind === 'bug' && diag
      })
      if (r.ok) {
        setMessage('')
        setMsg({ ok: true, text: t('feedback.sent') })
      } else setMsg({ ok: false, text: apiError(r.error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card feedback-card">
      <h2>{t('feedback.title')}</h2>
      <p className="muted small" style={{ marginTop: 0 }}>
        {t('feedback.text')}
      </p>
      <div className="feedback-kind" role="radiogroup" aria-label={t('feedback.title')}>
        {(['idea', 'bug', 'request'] as const).map((k) => (
          <button key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
            {t(k === 'idea' ? 'feedback.kindIdea' : k === 'bug' ? 'feedback.kindBug' : 'feedback.kindRequest')}
          </button>
        ))}
      </div>
      {kind === 'request' && (
        <p className="muted small" style={{ marginTop: 0 }}>
          {t('feedback.requestHint')}
        </p>
      )}
      <textarea
        className="feedback-text"
        rows={5}
        maxLength={MAX}
        placeholder={t(kind === 'idea' ? 'feedback.placeholderIdea' : kind === 'bug' ? 'feedback.placeholderBug' : 'feedback.placeholderRequest')}
        value={message}
        onChange={(e) => {
          setMessage(e.target.value)
          if (msg) setMsg(null)
        }}
      />
      {kind === 'bug' && (
        <label className="check-row" style={{ marginBottom: 10 }}>
          <input type="checkbox" checked={diag} onChange={(e) => setDiag(e.target.checked)} />
          <span>
            {t('feedback.diag')} <span className="muted small">{t('feedback.diagHint')}</span>
          </span>
        </label>
      )}
      <div className="path-row">
        <input
          className="webhook-input"
          maxLength={120}
          spellCheck={false}
          placeholder={t(needsContact ? 'feedback.contactNeeded' : 'feedback.contact')}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
        />
        <button className="primary" disabled={busy || size === 0} onClick={() => void send()}>
          {busy ? t('feedback.sending') : t('feedback.send')}
        </button>
      </div>
      {msg && <p className={`small ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</p>}
      <p className="muted small">{t('feedback.note')}</p>
    </section>
  )
}
