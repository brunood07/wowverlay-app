// Resumos em Markdown do Discord para colar no canal (limite de 2000 caracteres por mensagem).
import { aggregatePlayers } from '../aggregate'
import { difficultyName } from '../difficulty'
import { summarizePrep } from '../prep'
import type { MechanicStat, PullReport, PullSummary, RunBoss, RunReport, StatsBlock } from '../types'
import { buildVerdict, clock } from '../verdict'

export interface ShareOptions {
  hideNames: boolean
  includePrep: boolean
}

export const DISCORD_LIMIT = 2000
const MAX_POINTS = 4
const MAX_DEATHS = 5
const FOOTER = '-# Gerado pelo WoWverlay · wowverlay.brunolabs.tech'

/** Escapa o que o Discord interpretaria como formatação. */
export const esc = (s: string) => s.replace(/([\\*_~|`>])/g, '\\$1')

const pct = (x: number) => `${String(Math.round(x * 10) / 10).replace('.', ',')}%`
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function duration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Data do log (hora local tratada como UTC). */
const day = (t: number) => {
  const d = new Date(t)
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Junta as linhas sem passar do limite: corta do fim do corpo, mantendo o rodapé. */
function fit(lines: string[]): string {
  const body = [...lines]
  let text = [...body, FOOTER].join('\n')
  while (text.length > DISCORD_LIMIT && body.length > 1) {
    body.pop()
    text = [...body, '…', FOOTER].join('\n')
  }
  return text.length > DISCORD_LIMIT ? text.slice(0, DISCORD_LIMIT - 1) + '…' : text
}

function prepLine(r: PullReport): string | null {
  if (!r.combatants?.length) return null
  const s = summarizePrep(r.combatants)
  const parts = [
    s.noFlask.length ? `sem flask: ${s.noFlask.map((c) => esc(c.name)).join(', ')}` : null,
    s.noFood.length ? `sem comida: ${s.noFood.map((c) => esc(c.name)).join(', ')}` : null
  ].filter(Boolean)
  return `**Preparação:** ${parts.length ? parts.join(' · ') : 'todos com flask e comida ✅'}`
}

export function pullText(r: PullReport, attempts: PullSummary[], opts: ShareOptions): string {
  const verdict = buildVerdict(r, attempts)
  const result =
    r.result === 'kill'
      ? `✅ **Kill** em ${clock(r.durationMs)}`
      : r.result === 'wipe'
        ? `❌ **Wipe${r.bossHpPct !== null ? ` em ${pct(r.bossHpPct)}` : ''}** aos ${clock(r.durationMs)}`
        : `Em andamento (${clock(r.durationMs)})`
  const lines = [`**${esc(r.encounterName)} #${r.attempt}** · ${difficultyName(r.difficultyId)} · ${result}`]

  // A preparação tem linha própria (e só entra se pedida)
  const points = verdict.points.filter((p) => !p.text.startsWith('Preparação:')).slice(0, MAX_POINTS)
  if (points.length === 0) lines.push(`> ${esc(verdict.headline)}`)
  for (const p of points) lines.push(`- ${esc(p.text)}`)

  if (r.deaths.length) {
    const shown = r.deaths
      .slice(0, MAX_DEATHS)
      .map((d) => `${esc(d.name)} ${clock(d.offsetMs)} (${esc(d.ability)})`)
      .join(' · ')
    const more = r.deaths.length > MAX_DEATHS ? ` · +${r.deaths.length - MAX_DEATHS}` : ''
    lines.push(`**Mortes (${r.deaths.length}):** ${shown}${more}`)
  }
  if (opts.includePrep) {
    const prep = prepLine(r)
    if (prep) lines.push(prep)
  }
  return fit(lines)
}

// ---------- Noite de raide e run de dungeon ----------

export interface BossGroup {
  name: string
  pulls: RunBoss[]
  killedAt: number | null
  wipes: number
  bestHp: number | null
  timeMs: number
  deaths: number
}

/** Chefes da run na ordem em que foram puxados pela primeira vez. */
export function groupBosses(bosses: RunBoss[]): BossGroup[] {
  const map = new Map<string, BossGroup>()
  for (const b of bosses) {
    const key = String(b.encounterId ?? b.name)
    let g = map.get(key)
    if (!g) {
      g = { name: b.name, pulls: [], killedAt: null, wipes: 0, bestHp: null, timeMs: 0, deaths: 0 }
      map.set(key, g)
    }
    g.pulls.push(b)
    g.timeMs += b.durationMs
    g.deaths += b.deathCount ?? 0
    if (b.result === 'kill' && g.killedAt === null) g.killedAt = g.pulls.length
    if (b.result === 'wipe') {
      g.wipes++
      if (b.bossHpPct != null && (g.bestHp === null || b.bossHpPct < g.bestHp)) g.bestHp = b.bossHpPct
    }
  }
  return [...map.values()]
}

const isAvoidable = (m: MechanicStat, group: number) => m.spellId !== 'melee' && (group <= 1 || m.players.length / group < 0.8)

/** O que mais pesou num bloco (run inteira ou soma dos pulls de chefe). */
export function problems(block: StatsBlock, pulls: PullReport[] = []): string[] {
  const out: string[] = []
  const group = Math.max(block.players.length, 1)
  const killer = [...block.mechanics].filter((m) => m.spellId !== 'melee').sort((a, b) => b.killingBlows - a.killingBlows)[0]
  if (killer && killer.killingBlows >= 2) out.push(`${esc(killer.ability)} matou ${killer.killingBlows} jogadores`)

  const avoidable = block.mechanics
    .filter((m) => isAvoidable(m, group) && m.players.length >= 2 && m.ability !== killer?.ability)
    .sort((a, b) => b.hits - a.hits)[0]
  if (avoidable) out.push(`${esc(avoidable.ability)}: ${plural(avoidable.hits, 'acerto', 'acertos')} em ${avoidable.players.length} jogadores`)

  const missed = block.casts.filter((c) => c.interruptible).reduce((s, c) => s + c.completed, 0)
  if (missed > 0) {
    const top = block.casts.filter((c) => c.interruptible && c.completed > 0).sort((a, b) => b.completed - a.completed)[0]
    out.push(`${plural(missed, 'cast interrompível passou', 'casts interrompíveis passaram')}${top ? ` (mais: ${esc(top.ability)} ×${top.completed})` : ''}`)
  }

  if (pulls.length >= 3) {
    const first = aggregatePlayers(pulls).players.sort((a, b) => b.firstDeaths - a.firstDeaths)[0]
    if (first && first.firstDeaths >= 2) out.push(`1ª morte mais frequente: ${esc(first.name)} (${first.firstDeaths} pulls)`)
  }
  return out
}

/**
 * @param pulls relatórios dos pulls de chefe da run (para a noite de raide), na mesma anonimização
 */
export function runText(run: RunReport, pulls: PullReport[], _opts: ShareOptions): string {
  const groups = groupBosses(run.bosses)
  const lines: string[] = []
  if ((run.kind ?? 'dungeon') === 'raid') {
    const kills = groups.filter((g) => g.killedAt !== null).length
    const wipes = run.bosses.filter((b) => b.result === 'wipe').length
    lines.push(`**Noite de raide · ${esc(run.name)}** · ${difficultyName(run.difficultyId)} · ${day(run.startedAt)}`)
    lines.push(
      `⏱ ${duration(run.durationMs)} · ${plural(kills, 'kill', 'kills')} · ${plural(wipes, 'wipe', 'wipes')} · ${plural(run.deathCount, 'morte', 'mortes')}`
    )
    if (groups.length) lines.push('**Chefes**')
    for (const g of groups) {
      const detail =
        g.killedAt !== null
          ? `kill na #${g.killedAt}${g.wipes ? ` (${plural(g.wipes, 'wipe', 'wipes')}${g.bestHp !== null ? `, melhor ${pct(g.bestHp)}` : ''})` : ''}`
          : `${plural(g.wipes, 'wipe', 'wipes')}${g.bestHp !== null ? `, melhor ${pct(g.bestHp)}` : ''}`
      lines.push(`- ${g.killedAt !== null ? '✅' : '❌'} **${esc(g.name)}**: ${detail} · ${duration(g.timeMs)}`)
    }
  } else {
    const key = run.keyLevel ? ` +${run.keyLevel}` : ''
    const result =
      run.result === 'completed' ? ' · ✅ Key concluída' : run.result === 'failed' ? ' · ❌ Key não concluída' : ''
    const bossDeaths = run.deaths.filter((d) => d.context && d.context !== 'Trash').length
    lines.push(`**${esc(run.name)}${key}** · ${difficultyName(run.difficultyId)}${result} · ${day(run.startedAt)}`)
    lines.push(
      `⏱ ${duration(run.durationMs)} (${duration(run.combatMs)} em combate) · ${plural(run.deathCount, 'morte', 'mortes')}` +
        (run.deathCount ? ` (${bossDeaths} em chefes, ${run.deathCount - bossDeaths} no trash)` : '') +
        ` · ${plural(run.trashPulls, 'pull de trash', 'pulls de trash')}`
    )
    if (groups.length) lines.push('**Chefes**')
    for (const g of groups) {
      lines.push(
        `- ${g.killedAt !== null ? '✅' : '❌'} **${esc(g.name)}** ${duration(g.timeMs)}${g.wipes ? ` · ${plural(g.wipes, 'wipe', 'wipes')}` : ''}${g.deaths ? ` · ${plural(g.deaths, 'morte', 'mortes')}` : ''}`
      )
    }
  }
  const issues = problems(run, pulls)
  if (issues.length) {
    lines.push('**O que mais pesou**')
    for (const p of issues) lines.push(`- ${p}`)
  }
  return fit(lines)
}
