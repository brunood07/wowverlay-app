// "Por que wipou?": resumo em poucas frases do que decidiu o pull, a partir do relatório já calculado.
import { display, formatPct, t, tn } from './i18n'
import { summarizePrep } from './prep'
import type { MechanicStat, PullDeath, PullReport, PullSummary } from './types'

export type VerdictTone = 'bad' | 'warn' | 'info' | 'good'

export interface VerdictPoint {
  tone: VerdictTone
  text: string
  /** Frase de preparação (pode ser omitida ao compartilhar) */
  prep?: boolean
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
const UNKNOWN = 'Desconhecido'

export function clock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const names = (list: { name: string }[], max = 3) => {
  const shown = list.slice(0, max).map((x) => display(x.name))
  return list.length > max ? t('verdict.andMore', { names: shown.join(', '), n: list.length - max }) : shown.join(', ')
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
    headline = t('verdict.inProgress', { time: clock(r.durationMs) })
  } else if (r.result === 'kill') {
    headline = deaths.length
      ? tn('verdict.killWithDeaths', deaths.length, { time: clock(r.durationMs) })
      : t('verdict.killNoDeaths', { time: clock(r.durationMs) })
  } else if (r.durationMs < RESET_MAX_MS && deaths.length <= 1) {
    return { headline: t('verdict.reset', { time: clock(r.durationMs) }), points: [] }
  } else {
    const params = { boss: r.bossName ? display(r.bossName) : '', hp: r.bossHpPct !== null ? formatPct(r.bossHpPct) : '', time: clock(r.durationMs) }
    headline =
      r.bossName && r.bossHpPct !== null
        ? t('verdict.wipeBossHp', params)
        : r.bossName
          ? t('verdict.wipeBoss', params)
          : r.bossHpPct !== null
            ? t('verdict.wipeHp', params)
            : t('verdict.wipe', params)
    if (best && r.bossHpPct !== null) {
      if (r.bossHpPct <= best.bossHpPct!) points.push({ tone: 'good', text: t('verdict.bestSoFar') })
      else points.push({ tone: 'info', text: t('verdict.bestWas', { n: best.attempt, hp: formatPct(best.bossHpPct!) }) })
    }
  }

  // ---------- Mortes ----------
  const c = collapse(deaths)
  const collapseMin = Math.max(3, Math.ceil(group * 0.3))
  if (c && c.list.length >= collapseMin && r.result !== 'kill') {
    const cause = mostCommon(c.list.map((d) => d.ability).filter((a) => a !== UNKNOWN))
    const span = Math.max(1, Math.round((c.list[c.list.length - 1].offsetMs - c.start.offsetMs) / 1000))
    const base = { time: clock(c.start.offsetMs), n: c.list.length, s: span }
    points.push({
      tone: 'bad',
      text:
        cause && cause[1] >= 2
          ? t('verdict.collapseCause', { ...base, k: cause[1], ability: display(cause[0]) })
          : t('verdict.collapse', base)
    })
  }

  const first = deaths[0]
  if (first) {
    const m = mech(first.ability)
    const details = [
      isAvoidable(m, group) ? t('verdict.avoidable') : null,
      first.defensives.length === 0 ? t('verdict.noDefensive') : null
    ].filter(Boolean)
    points.push({
      tone: r.result === 'kill' ? 'warn' : 'bad',
      text: t(details.length ? 'verdict.firstDeathDetails' : 'verdict.firstDeath', {
        name: display(first.name),
        ability: display(first.ability),
        time: clock(first.offsetMs),
        details: details.join(', ')
      })
    })
  }

  const killer = [...r.mechanics].filter((m) => m.spellId !== 'melee').sort((a, b) => b.killingBlows - a.killingBlows)[0]
  if (killer && killer.killingBlows >= 2) {
    points.push({ tone: 'bad', text: t('verdict.killer', { ability: display(killer.ability), n: killer.killingBlows }) })
  }

  const noDef = deaths.filter((d) => d.defensives.length === 0)
  if (deaths.length >= 2 && noDef.length >= 2) {
    points.push({ tone: 'warn', text: t('verdict.noDefDeaths', { n: noDef.length, total: deaths.length }) })
  }

  // ---------- Mecânicas e kicks ----------
  const avoidable = r.mechanics
    .filter((m) => isAvoidable(m, group) && m.players.length >= 2)
    .sort((a, b) => b.players.length - a.players.length || b.hits - a.hits)[0]
  if (avoidable && avoidable.ability !== killer?.ability) {
    points.push({
      tone: 'warn',
      text: t('verdict.avoidableHit', {
        ability: display(avoidable.ability),
        players: avoidable.players.length,
        group,
        hits: tn('verdict.hits', avoidable.hits)
      })
    })
  }

  if (r.missedInterrupts > 0) {
    const top = r.casts.filter((x) => x.interruptible && x.completed > 0).sort((a, b) => b.completed - a.completed)[0]
    const missed = tn('verdict.missedCasts', r.missedInterrupts)
    points.push({
      tone: 'warn',
      text: top ? t('verdict.missedTop', { missed, ability: display(top.ability), n: top.completed }) : t('verdict.missed', { missed })
    })
  }

  // ---------- Lust ----------
  const lust = r.timeline?.marks.find((m) => m.kind === 'lust')
  if (r.timeline && r.result === 'wipe' && r.durationMs > 60000 && !lust) {
    points.push({ tone: 'info', text: t('verdict.noLust') })
  }

  // ---------- Preparação ----------
  if (r.combatants?.length) {
    const prep = summarizePrep(r.combatants)
    const missing = [
      prep.noFlask.length ? t('verdict.noFlask', { n: prep.noFlask.length, names: names(prep.noFlask) }) : null,
      prep.noFood.length ? t('verdict.noFood', { n: prep.noFood.length, names: names(prep.noFood) }) : null
    ].filter(Boolean)
    if (missing.length) points.push({ tone: 'info', text: t('verdict.prep', { list: missing.join('; ') }), prep: true })
  }

  // Mais graves primeiro, mantendo a ordem dentro de cada tom
  const order: Record<VerdictTone, number> = { good: 0, bad: 1, warn: 2, info: 3 }
  points.sort((a, b) => order[a.tone] - order[b.tone])
  return { headline, points: points.slice(0, MAX_POINTS) }
}
