// "Por que wipou?": resumo em poucas frases do que decidiu o pull, a partir do relatório já calculado.
import { summarizePrep } from './prep'
import type { MechanicStat, PullDeath, PullReport, PullSummary } from './types'

export type VerdictTone = 'bad' | 'warn' | 'info' | 'good'

export interface VerdictPoint {
  tone: VerdictTone
  text: string
}

export interface Verdict {
  headline: string
  points: VerdictPoint[]
}

/** Mortes em sequência: janela e mínimo para chamar de "o pull desmoronou". */
const COLLAPSE_WINDOW_MS = 15000
/** Wipe curto e quase sem mortes: provavelmente reset proposital. */
const RESET_MAX_MS = 20000
/** Mecânica que acerta pelo menos essa fração do grupo é dano inevitável (mesma regra da aba Jogadores). */
const RAID_WIDE = 0.8
const MAX_POINTS = 6

export function clock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const pct = (x: number) => `${String(Math.round(x * 10) / 10).replace('.', ',')}%`
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const names = (list: { name: string }[], max = 3) => {
  const shown = list.slice(0, max).map((x) => x.name)
  return list.length > max ? `${shown.join(', ')} e mais ${list.length - max}` : shown.join(', ')
}

function isAvoidable(m: MechanicStat | undefined, groupSize: number): boolean {
  if (!m || m.spellId === 'melee') return false
  return groupSize <= 1 || m.players.length / groupSize < RAID_WIDE
}

/** Maior sequência de mortes dentro de COLLAPSE_WINDOW_MS. */
function collapse(deaths: PullDeath[]): { start: PullDeath; list: PullDeath[] } | null {
  let best: PullDeath[] = []
  for (let i = 0; i < deaths.length; i++) {
    const list = deaths.filter((d) => d.offsetMs >= deaths[i].offsetMs && d.offsetMs - deaths[i].offsetMs <= COLLAPSE_WINDOW_MS)
    if (list.length > best.length) best = list
  }
  return best.length ? { start: best[0], list: best } : null
}

function mostCommon(values: string[]): [string, number] | null {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])[0] ?? null
}

/**
 * @param attempts outras tentativas do mesmo chefe e dificuldade (para comparar com a melhor)
 */
export function buildVerdict(r: PullReport, attempts: PullSummary[] = []): Verdict {
  const group = Math.max(r.players.length, r.groupSize, 1)
  const deaths = r.deaths
  const points: VerdictPoint[] = []
  const mech = (ability: string) => r.mechanics.find((m) => m.ability === ability)

  // ---------- Manchete ----------
  const others = attempts.filter((a) => a.id !== r.id && a.result === 'wipe' && a.bossHpPct !== null)
  const best = others.reduce<PullSummary | null>((b, a) => (b === null || a.bossHpPct! < b.bossHpPct! ? a : b), null)
  let headline: string
  if (r.result === 'inProgress') {
    headline = `Pull em andamento (${clock(r.durationMs)}).`
  } else if (r.result === 'kill') {
    headline = `Kill em ${clock(r.durationMs)}${deaths.length ? ` com ${plural(deaths.length, 'morte', 'mortes')}` : ' sem mortes'}.`
  } else if (r.durationMs < RESET_MAX_MS && deaths.length <= 1) {
    return {
      headline: `Wipe rápido aos ${clock(r.durationMs)}: provavelmente um reset.`,
      points: []
    }
  } else {
    const hp = r.bossHpPct !== null ? ` em ${pct(r.bossHpPct)}` : ''
    headline = `Wipe${r.bossName ? ` com ${r.bossName}` : ''}${hp} aos ${clock(r.durationMs)}.`
    if (best && r.bossHpPct !== null) {
      if (r.bossHpPct <= best.bossHpPct!) points.push({ tone: 'good', text: 'Melhor tentativa até agora.' })
      else points.push({ tone: 'info', text: `A melhor tentativa (#${best.attempt}) chegou a ${pct(best.bossHpPct!)}.` })
    }
  }

  // ---------- Mortes ----------
  const c = collapse(deaths)
  const collapseMin = Math.max(3, Math.ceil(group * 0.3))
  if (c && c.list.length >= collapseMin && r.result !== 'kill') {
    const cause = mostCommon(c.list.map((d) => d.ability).filter((a) => a !== 'Desconhecido'))
    const span = Math.max(1, Math.round((c.list[c.list.length - 1].offsetMs - c.start.offsetMs) / 1000))
    points.push({
      tone: 'bad',
      text:
        `O pull desmoronou aos ${clock(c.start.offsetMs)}: ${c.list.length} mortes em ${span} s` +
        (cause && cause[1] >= 2 ? `, ${cause[1]} delas por ${cause[0]}.` : '.')
    })
  }

  const first = deaths[0]
  if (first) {
    const m = mech(first.ability)
    const details = [
      isAvoidable(m, group) ? 'mecânica evitável' : null,
      first.defensives.length === 0 ? 'sem defensivo' : null
    ].filter(Boolean)
    points.push({
      tone: r.result === 'kill' ? 'warn' : 'bad',
      text: `1ª morte: ${first.name} por ${first.ability} aos ${clock(first.offsetMs)}${details.length ? ` (${details.join(', ')})` : ''}.`
    })
  }

  const killer = [...r.mechanics].filter((m) => m.spellId !== 'melee').sort((a, b) => b.killingBlows - a.killingBlows)[0]
  if (killer && killer.killingBlows >= 2) {
    points.push({ tone: 'bad', text: `${killer.ability} matou ${killer.killingBlows} jogadores.` })
  }

  const noDef = deaths.filter((d) => d.defensives.length === 0)
  if (deaths.length >= 2 && noDef.length >= 2) {
    points.push({ tone: 'warn', text: `${noDef.length} de ${deaths.length} mortes sem nenhum defensivo nos 30 s anteriores.` })
  }

  // ---------- Mecânicas e kicks ----------
  const avoidable = r.mechanics
    .filter((m) => isAvoidable(m, group) && m.players.length >= 2)
    .sort((a, b) => b.players.length - a.players.length || b.hits - a.hits)[0]
  if (avoidable && avoidable.ability !== killer?.ability) {
    points.push({
      tone: 'warn',
      text: `${avoidable.ability} acertou ${avoidable.players.length} de ${group} jogadores (${plural(avoidable.hits, 'acerto', 'acertos')}).`
    })
  }

  if (r.missedInterrupts > 0) {
    const top = r.casts.filter((x) => x.interruptible && x.completed > 0).sort((a, b) => b.completed - a.completed)[0]
    points.push({
      tone: 'warn',
      text:
        `${plural(r.missedInterrupts, 'cast interrompível passou', 'casts interrompíveis passaram')}` +
        (top ? ` (mais: ${top.ability} ×${top.completed}).` : '.')
    })
  }

  // ---------- Lust ----------
  const lust = r.timeline?.marks.find((m) => m.kind === 'lust')
  if (r.timeline && r.result === 'wipe' && r.durationMs > 60000 && !lust) {
    points.push({ tone: 'info', text: 'Nenhum lust registrado no pull.' })
  }

  // ---------- Preparação ----------
  if (r.combatants?.length) {
    const prep = summarizePrep(r.combatants)
    const missing = [
      prep.noFlask.length ? `${prep.noFlask.length} sem flask (${names(prep.noFlask)})` : null,
      prep.noFood.length ? `${prep.noFood.length} sem comida (${names(prep.noFood)})` : null
    ].filter(Boolean)
    if (missing.length) points.push({ tone: 'info', text: `Preparação: ${missing.join('; ')}.` })
  }

  // Mais graves primeiro, mantendo a ordem dentro de cada tom
  const order: Record<VerdictTone, number> = { good: 0, bad: 1, warn: 2, info: 3 }
  points.sort((a, b) => order[a.tone] - order[b.tone])
  return { headline, points: points.slice(0, MAX_POINTS) }
}
