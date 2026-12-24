// Recurso Pro: envia o resumo (texto + imagem do "Compartilhar") ao canal do Discord, pela API.
// Automático ao fim de cada pull/run (se ligado) ou manual pelo diálogo de compartilhar.
import { applyShareOptions, loadShareData, shareText, type ShareSource } from '../shared/export/shareData'
import type { ApiResult, AppConfig, DiscordPostStatus, PullReport, RunReport, ShareTarget } from '../shared/types'
import type { AccountClient } from './accountClient'

/** Limite de texto de uma mensagem do Discord */
const MAX_CONTENT = 2000

export interface DiscordPosterDeps {
  source: ShareSource
  client: () => AccountClient | null
  config: () => AppConfig
  /** PNG do cartão de compartilhamento (null se falhar) */
  renderImage: (target: ShareTarget) => Promise<Buffer | null>
  onStatus: (status: DiscordPostStatus) => void
}

export function clampContent(text: string): string {
  return text.length <= MAX_CONTENT ? text : `${text.slice(0, MAX_CONTENT - 1)}…`
}

/** Decide se o fim de um pull deve ir automaticamente para o Discord. */
export function shouldAutoPostPull(cfg: AppConfig['discordAuto'], report: Pick<PullReport, 'result'>): boolean {
  if (!cfg.enabled || cfg.pulls === 'none') return false
  return cfg.pulls === 'all' || report.result === 'kill'
}

export function createDiscordPoster(deps: DiscordPosterDeps) {
  let queue: Promise<unknown> = Promise.resolve()
  let last: DiscordPostStatus | null = null

  async function post(target: ShareTarget, label: string): Promise<ApiResult> {
    const client = deps.client()
    if (!client) return { ok: false, error: 'signed_out' }
    if (!client.isPaid()) return { ok: false, error: 'pro_required' }
    const opts = deps.config().share
    const raw = await loadShareData(target, deps.source)
    if (!raw) return { ok: false, error: 'not_found' }
    const text = clampContent(shareText(applyShareOptions(raw, opts), opts))
    const image = await deps.renderImage(target).catch(() => null)
    const result = await client.postDiscord(text, image ?? undefined)
    last = { at: Date.now(), ok: result.ok, error: result.ok ? undefined : result.error, label }
    deps.onStatus(last)
    return result
  }

  /** Um envio por vez, na ordem (pulls seguidos não se atropelam) */
  function enqueue(target: ShareTarget, label: string): Promise<ApiResult> {
    const next = queue.then(() => post(target, label)).catch((e): ApiResult => {
      // Falha ao montar o resumo (não é rede): registra para aparecer nas Configurações
      console.warn('[wow-overlay] Falha ao montar o resumo para o Discord', e)
      last = { at: Date.now(), ok: false, error: 'internal', label }
      deps.onStatus(last)
      return { ok: false, error: 'internal' }
    })
    queue = next
    return next
  }

  return {
    lastStatus: () => last,
    send: enqueue,
    onPullComplete(report: PullReport) {
      if (!shouldAutoPostPull(deps.config().discordAuto, report) || !deps.client()?.isPaid()) return
      void enqueue({ kind: 'pull', id: report.id }, report.encounterName)
    },
    onRunComplete(run: RunReport) {
      const cfg = deps.config().discordAuto
      if (!cfg.enabled || !cfg.runs || !deps.client()?.isPaid()) return
      void enqueue({ kind: 'run', id: run.id }, run.name)
    }
  }
}
