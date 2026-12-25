// Sugestões e bugs: manda o texto para a API (com ou sem conta). Junto vão só a versão do app,
// a do Windows e o idioma; nada do histórico de pulls nem do combat log.
import type { ApiResult, FeedbackInput } from '../shared/types'
import type { AccountClient } from './accountClient'

export const FEEDBACK_MIN = 10
export const FEEDBACK_MAX = 4000

export interface FeedbackDeps {
  apiUrl: string
  fetch?: typeof fetch
  /** Conta logada (o relato fica ligado a ela); null = envio anônimo */
  client: AccountClient | null
  appVersion: string
  os: string
  locale: string
}

/** Confere o que veio da janela (tipos e tamanhos); null = inválido */
export function cleanFeedback(v: unknown): FeedbackInput | null {
  if (!v || typeof v !== 'object') return null
  const f = v as Record<string, unknown>
  if (f.kind !== 'bug' && f.kind !== 'idea') return null
  if (typeof f.message !== 'string') return null
  const message = f.message.trim()
  if (message.length < FEEDBACK_MIN || message.length > FEEDBACK_MAX) return null
  const contact = typeof f.contact === 'string' ? f.contact.trim().slice(0, 120) : ''
  return { kind: f.kind, message, contact: contact || undefined }
}

export async function sendFeedback(input: FeedbackInput, deps: FeedbackDeps): Promise<ApiResult> {
  const body = JSON.stringify({
    ...input,
    appVersion: deps.appVersion.slice(0, 20),
    os: deps.os.slice(0, 60),
    locale: deps.locale.slice(0, 10)
  })
  const init: RequestInit = { method: 'POST', headers: { 'content-type': 'application/json' }, body }
  try {
    const res =
      deps.client?.state().status === 'signed-in'
        ? await deps.client.authorized('/feedback', init)
        : await (deps.fetch ?? fetch)(`${deps.apiUrl}/feedback`, { ...init, signal: AbortSignal.timeout(15_000) })
    if (res.ok) return { ok: true, value: null }
    if (res.status === 429) return { ok: false, error: 'rate_limited' }
    const err = (await res.json().catch(() => ({}))) as { error?: unknown }
    return { ok: false, error: typeof err.error === 'string' ? err.error.slice(0, 40) : `http_${res.status}` }
  } catch {
    return { ok: false, error: 'network' }
  }
}
