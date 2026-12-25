// Resumos em Markdown do Discord para colar no canal (limite de 2000 caracteres por mensagem).
import { aggregatePlayers } from '../aggregate'
import { difficultyName } from '../difficulty'
import { display, formatPct, intlTag, t, tn } from '../i18n'
import { summarizePrep } from '../prep'
import type { MechanicStat, PullReport, PullSummary, RunBoss, RunReport, StatsBlock } from '../types'
import { buildVerdict, clock } from '../verdict'

export interface ShareOptions {
  hideNames: boolean
  includePrep: boolean
  includeNote?: boolean
}

/** A nota do pull numa linha só (o Discord quebra o resumo se ela tiver várias) */
const NOTE_CHARS = 300
export const noteLine = (note: string) => {
  const one = note.replace(/\s*\n+\s*/g, ' / ').trim()
  return one.length > NOTE_CHARS ? `${one.slice(0, NOTE_CHARS - 1)}…` : one
}

export const DISCORD_LIMIT = 2000
const MAX_POINTS = 4
const MAX_DEATHS = 5

/** Escapa o que o Discord interpretaria como formatação. */
export const esc = (s: string) => s.replace(/([\\*_~|`>])/g, '\\$1')
/** Nome vindo do relatório: traduz os marcadores internos e escapa. */
const name = (s: string) => esc(display(s))

export function duration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Data do log (hora local tratada como UTC). */
const day = (ms: number) => new Date(ms).toLocaleDateString(intlTag(), { timeZone: 'UTC', day: '2-digit', month: '2-digit' })

/** Junta as linhas sem passar do limite: corta do fim do corpo, mantendo o rodapé. */
function fit(lines: string[]): string {
  const footer = t('discord.footer')
  const body = [...lines]
  let text = [...body, footer].join('\n')
  while (text.length > DISCORD_LIMIT && body.length > 1) {
    body.pop()
    text = [...body, '…', footer].join('\n')
  }
  return text.length > DISCORD_LIMIT ? text.slice(0, DISCORD_LIMIT - 1) + '…' : text
}

function prepLine(r: PullReport): string | null {
  if (!r.combatants?.length) return null
  const s = summarizePrep(r.combatants)
  const parts = [
    s.noFlask.length ? t('discord.noFlask', { names: s.noFlask.map((c) => name(c.name)).join(', ') }) : null,
    s.noFood.length ? t('discord.noFood', { names: s.noFood.map((c) => name(c.name)).join(', ') }) : null
  ].filter(Boolean)
  return t('discord.prep', { list: parts.length ? parts.join(' · ') : t('discord.allPrepared') })
}

export function pullText(r: PullReport, attempts: PullSummary[], opts: ShareOptions, note?: string | null): string {
  const verdict = buildVerdict(r, attempts)
  const time = clock(r.durationMs)
  const result =
    r.result === 'kill'
      ? t('discord.kill', { time })
      : r.result === 'wipe'
        ? r.bossHpPct !== null
          ? t('discord.wipeHp', { hp: formatPct(r.bossHpPct), time })
          : t('discord.wipe', { time })
        : t('discord.inProgress', { time })
  const lines = [`**${name(r.encounterName)} #${r.attempt}** · ${difficultyName(r.difficultyId)} · ${result}`]

  // A preparação tem linha própria (e só entra se pedida)
  const points = verdict.points.filter((p) => !p.prep).slice(0, MAX_POINTS)
  if (points.length === 0) lines.push(`> ${esc(verdict.headline)}`)
  for (const p of points) lines.push(`- ${esc(p.text)}`)
  if (note) lines.push(`✎ ${esc(noteLine(note))}`)

  if (r.deaths.length) {
    const shown = r.deaths
      .slice(0, MAX_DEATHS)
      .map((d) => `${name(d.name)} ${clock(d.offsetMs)} (${name(d.ability)})`)
      .join(' · ')
    const more = r.deaths.length > MAX_DEATHS ? ` · +${r.deaths.length - MAX_DEATHS}` : ''
    lines.push(`${t('discord.deaths', { n: r.deaths.length })} ${shown}${more}`)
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

/** O que mais pesou num bloco (run inteira ou soma dos pulls de chefe). Texto sem formatação do Discord. */
export function problems(block: StatsBlock, pulls: PullReport[] = []): string[] {
  const out: string[] = []
  const group = Math.max(block.players.length, 1)
  const killer = [...block.mechanics].filter((m) => m.spellId !== 'melee').sort((a, b) => b.killingBlows - a.killingBlows)[0]
  if (killer && killer.killingBlows >= 2) out.push(t('verdict.killer', { ability: display(killer.ability), n: killer.killingBlows }).replace(/\.$/, ''))

  const avoidable = block.mechanics
    .filter((m) => isAvoidable(m, group) && m.players.length >= 2 && m.ability !== killer?.ability)
    .sort((a, b) => b.hits - a.hits)[0]
  if (avoidable) {
    out.push(t('discord.avoidable', { ability: display(avoidable.ability), hits: tn('verdict.hits', avoidable.hits), players: avoidable.players.length }))
  }

  const missed = block.casts.filter((c) => c.interruptible).reduce((s, c) => s + c.completed, 0)
  if (missed > 0) {
    const top = block.casts.filter((c) => c.interruptible && c.completed > 0).sort((a, b) => b.completed - a.completed)[0]
    const text = tn('verdict.missedCasts', missed)
    out.push(top ? t('verdict.missedTop', { missed: text, ability: display(top.ability), n: top.completed }).replace(/\.$/, '') : text)
  }

  if (pulls.length >= 3) {
    const first = aggregatePlayers(pulls).players.sort((a, b) => b.firstDeaths - a.firstDeaths)[0]
    if (first && first.firstDeaths >= 2) out.push(t('discord.frequentFirst', { name: display(first.name), n: first.firstDeaths }))
  }
  return out
}

/**
 * @param pulls relatórios dos pulls de chefe da run (para a noite de raide), na mesma anonimização
 */
export function runText(run: RunReport, pulls: PullReport[], _opts: ShareOptions): string {
  const groups = groupBosses(run.bosses)
  const lines: string[] = []
  const best = (g: BossGroup) => (g.bestHp !== null ? t('discord.best', { hp: formatPct(g.bestHp) }) : '')
  if ((run.kind ?? 'dungeon') === 'raid') {
    const kills = groups.filter((g) => g.killedAt !== null).length
    const wipes = run.bosses.filter((b) => b.result === 'wipe').length
    lines.push(`**${t('discord.raidNight', { name: name(run.name) })}** · ${difficultyName(run.difficultyId)} · ${day(run.startedAt)}`)
    lines.push(
      `⏱ ${duration(run.durationMs)} · ${tn('discord.kills', kills)} · ${tn('discord.wipes', wipes)} · ${tn('discord.deathsCount', run.deathCount)}`
    )
    if (groups.length) lines.push(`**${t('discord.bosses')}**`)
    for (const g of groups) {
      const wipesText = g.wipes ? tn('discord.wipes', g.wipes) : ''
      const detail =
        g.killedAt !== null
          ? t('discord.killAt', { n: g.killedAt }) + (g.wipes ? ` (${[wipesText, best(g)].filter(Boolean).join(', ')})` : '')
          : [wipesText, best(g)].filter(Boolean).join(', ')
      lines.push(`- ${g.killedAt !== null ? '✅' : '❌'} **${name(g.name)}**: ${detail} · ${duration(g.timeMs)}`)
    }
  } else {
    const key = run.keyLevel ? ` +${run.keyLevel}` : ''
    const result =
      run.result === 'completed' ? ` · ✅ ${t('run.result.completed')}` : run.result === 'failed' ? ` · ❌ ${t('run.result.failed')}` : ''
    const bossDeaths = run.deaths.filter((d) => d.context && d.context !== 'Trash').length
    lines.push(`**${name(run.name)}${key}** · ${difficultyName(run.difficultyId)}${result} · ${day(run.startedAt)}`)
    lines.push(
      `⏱ ${t('discord.duration', { total: duration(run.durationMs), combat: duration(run.combatMs) })} · ${tn('discord.deathsCount', run.deathCount)}` +
        (run.deathCount ? ` (${t('discord.deathsWhere', { boss: bossDeaths, trash: run.deathCount - bossDeaths })})` : '') +
        ` · ${tn('discord.trashPulls', run.trashPulls)}`
    )
    if (groups.length) lines.push(`**${t('discord.bosses')}**`)
    for (const g of groups) {
      lines.push(
        `- ${g.killedAt !== null ? '✅' : '❌'} **${name(g.name)}** ${duration(g.timeMs)}${g.wipes ? ` · ${tn('discord.wipes', g.wipes)}` : ''}${g.deaths ? ` · ${tn('discord.deathsCount', g.deaths)}` : ''}`
      )
    }
  }
  const issues = problems(run, pulls)
  if (issues.length) {
    lines.push(`**${t('discord.weighed')}**`)
    for (const p of issues) lines.push(`- ${esc(p)}`)
  }
  return fit(lines)
}
