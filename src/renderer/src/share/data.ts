import { aliasMap, anonymize } from '../../../shared/export/anonymize'
import { pullText, runText } from '../../../shared/export/discordText'
import type { PullReport, PullSummary, RunReport, ShareConfig, ShareTarget } from '../../../shared/types'

export type ShareData =
  | { kind: 'pull'; report: PullReport; attempts: PullSummary[]; best: PullReport | null }
  | { kind: 'run'; run: RunReport; pulls: PullReport[] }

/** Carrega tudo o que o cartão e o texto precisam (melhor tentativa, pulls da noite). */
export async function loadShareData(target: ShareTarget): Promise<ShareData | null> {
  if (target.kind === 'pull') {
    const report = await window.api.getPull(target.id)
    if (!report) return null
    const attempts = (await window.api.listPulls()).filter(
      (p) => p.encounterId === report.encounterId && p.difficultyId === report.difficultyId
    )
    const bestId =
      report.result === 'kill'
        ? null
        : attempts
            .filter((p) => p.id !== report.id && p.result === 'wipe' && p.bossHpPct !== null)
            .sort((a, b) => a.bossHpPct! - b.bossHpPct!)[0]?.id
    const best = bestId ? await window.api.getPull(bestId) : null
    return { kind: 'pull', report, attempts, best }
  }
  const run = await window.api.getRun(target.id)
  if (!run) return null
  const pulls = (await Promise.all(run.bosses.map((b) => window.api.getPull(b.pullId)))).filter(
    (r): r is PullReport => r !== null
  )
  return { kind: 'run', run, pulls }
}

/** Aplica "ocultar nomes" em todos os relatórios com o mesmo mapa (o mesmo jogador vira o mesmo apelido). */
export function applyShareOptions(data: ShareData, opts: ShareConfig): ShareData {
  if (!opts.hideNames) return data
  const reports = data.kind === 'pull' ? [data.report, ...(data.best ? [data.best] : [])] : data.pulls
  const spec = new Map<string, number>()
  for (const r of reports) for (const c of r.combatants ?? []) spec.set(c.guid, c.specId)
  // União dos jogadores (a melhor tentativa pode ter alguém que não estava neste pull)
  const seen = new Map<string, { guid: string; name: string }>()
  for (const pl of [...(data.kind === 'pull' ? [] : data.run.players), ...reports.flatMap((r) => r.players)]) seen.set(pl.guid, pl)
  const players = [...seen.values()]
  const aliases = aliasMap(players, (g) => spec.get(g))
  return data.kind === 'pull'
    ? {
        kind: 'pull',
        report: anonymize(data.report, aliases),
        attempts: data.attempts,
        best: data.best ? anonymize(data.best, aliases) : null
      }
    : { kind: 'run', run: anonymize(data.run, aliases), pulls: data.pulls.map((p) => anonymize(p, aliases)) }
}

export function shareText(data: ShareData, opts: ShareConfig): string {
  return data.kind === 'pull' ? pullText(data.report, data.attempts, opts) : runText(data.run, data.pulls, opts)
}
