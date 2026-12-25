// Sugestões e bugs: manda o texto para a API (com ou sem conta). Junto vão só a versão do app,
// a do Windows e o idioma; nada do histórico de pulls nem do combat log. O diagnóstico é opcional.
import type { AddonStatus, ApiResult, FeedbackInput, LogStatus, UpdateStatus } from '../shared/types'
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
  if (f.kind !== 'bug' && f.kind !== 'idea' && f.kind !== 'request') return null
  if (typeof f.message !== 'string') return null
  const message = f.message.trim()
  if (message.length < FEEDBACK_MIN || message.length > FEEDBACK_MAX) return null
  const contact = typeof f.contact === 'string' ? f.contact.trim().slice(0, 120) : ''
  // Pedido sem contato não tem como ser respondido
  if (f.kind === 'request' && contact.length < 3) return null
  return { kind: f.kind, message, contact: contact || undefined, includeDiagnostics: f.includeDiagnostics === true }
}

/** O que o app sabe do próprio estado (só o necessário para entender um bug) */
export interface DiagnosticsInput {
  now: number
  wowFolderSet: boolean
  logsFound: boolean
  log: LogStatus | null
  addon: AddonStatus | null
  update: UpdateStatus | null
  pulls: number
  runs: number
  overlayEnabled: boolean
  language: string
  account: string
  discordAuto: boolean
}

/**
 * Texto do diagnóstico. Sem nomes de jogadores, sem histórico e sem caminhos com o nome do usuário do Windows:
 * a pasta pessoal vira "~" e qualquer "C:\Users\<nome>" vira "C:\Users\~".
 */
export function buildDiagnostics(d: DiagnosticsInput, home: string): string {
  const ago = (t: number | null | undefined) => (t ? `${Math.max(0, Math.round((d.now - t) / 1000))} s atrás` : '—')
  const file = d.log?.file ? d.log.file.split(/[\\/]/).pop() : null
  const addon = d.addon
    ? d.addon.installed
      ? `instalado v${d.addon.version ?? '?'}${d.addon.upToDate ? '' : ' (desatualizado)'}`
      : 'não instalado'
    : '—'
  const lines = [
    `pasta do WoW: ${d.wowFolderSet ? 'definida' : 'não definida'} · pasta Logs: ${d.logsFound ? 'encontrada' : 'não encontrada'}`,
    `leitor: ${d.log ? 'ativo' : 'parado'} · arquivo: ${file ?? '—'}`,
    `última linha lida: ${ago(d.log?.lastLineAt)} · arquivo cresceu: ${ago(d.log?.fileUpdatedAt)} · atraso: ${d.log?.lagMs != null ? `${d.log.lagMs} ms` : '—'}`,
    d.log?.replayProgress != null ? `relendo histórico: ${Math.round(d.log.replayProgress * 100)}%` : null,
    d.log?.error ? `erro do leitor: ${d.log.error}` : null,
    `addon: ${addon}`,
    `atualização: ${d.update ? `${d.update.state}${d.update.message ? ` (${d.update.message})` : ''}` : '—'}`,
    `pulls salvos: ${d.pulls} · runs salvas: ${d.runs}`,
    `overlay: ${d.overlayEnabled ? 'visível' : 'oculto'} · idioma: ${d.language} · conta: ${d.account} · Discord automático: ${d.discordAuto ? 'ligado' : 'desligado'}`
  ].filter((l): l is string => !!l)
  let text = lines.join('\n')
  if (home) text = text.split(home).join('~')
  return text.replace(/([A-Za-z]:[\\/]Users[\\/])[^\\/\s]+/gi, '$1~').slice(0, 4000)
}

export async function sendFeedback(input: FeedbackInput, deps: FeedbackDeps, diagnostics?: string): Promise<ApiResult> {
  const { includeDiagnostics: _include, ...rest } = input
  const body = JSON.stringify({
    ...rest,
    ...(diagnostics ? { diagnostics } : {}),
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
