// Comparar duas tentativas do mesmo chefe: onde as curvas de vida se separaram, os números lado a lado
// e o que mais mudou (mecânicas e jogadores). Funções puras: a tela só desenha o resultado.
import { aggregatePlayers } from './aggregate'
import type { PullReport, PullSummary } from './types'

/** Qual tentativa foi melhor numa linha da tabela ('a' = a selecionada) */
export type Better = 'a' | 'b' | null

export interface CompareRow {
  key: 'duration' | 'bossHp' | 'deaths' | 'firstDeath' | 'lust' | 'raidCds' | 'bres' | 'missedInterrupts' | 'avoidableHits' | 'damage' | 'healing'
  /** null = não se aplica (ex.: sem lust) */
  a: number | null
  b: number | null
  better: Better
}

export interface Divergence {
  /** ms desde o início em que a diferença de vida do chefe passou a ficar grande */
  atMs: number
  /** Tentativa que estava à frente (chefe com menos vida) */
  ahead: 'a' | 'b'
  /** Diferença em pontos de % de vida nesse momento */
  gapPct: number
}

export interface DiffEntry {
  key: string
  label: string
  a: number
  b: number
}

export interface PlayerDiff {
  guid: string
  name: string
  deathsA: number
  deathsB: number
  hitsA: number
  hitsB: number
}

export interface Comparison {
  rows: CompareRow[]
  divergence: Divergence | null
  mechanics: DiffEntry[]
  players: PlayerDiff[]
}

/** A diferença precisa passar disto (pontos de %)… */
const GAP = 5
/** …e não voltar a ficar abaixo de GAP_HOLD nos próximos HOLD_MS (evita ruído no começo da luta) */
const GAP_HOLD = 2
const HOLD_MS = 15_000

/** Vida do chefe num instante (última amostra até ali); null antes da primeira amostra */
export function hpAt(samples: [number, number][], ms: number): number | null {
  let v: number | null = null
  for (const [t, hp] of samples) {
    if (t > ms) break
    v = hp
  }
  return v
}

/** Primeiro momento em que uma tentativa abre vantagem clara sobre a outra e mantém. */
export function findDivergence(a: [number, number][], b: [number, number][]): Divergence | null {
  if (a.length < 2 || b.length < 2) return null
  const end = Math.min(a[a.length - 1]![0], b[b.length - 1]![0])
  const times = [...new Set([...a, ...b].map(([t]) => t))].filter((t) => t <= end).sort((x, y) => x - y)
  const gapAt = (t: number) => {
    const ha = hpAt(a, t)
    const hb = hpAt(b, t)
    return ha === null || hb === null ? null : hb - ha // > 0: A com menos vida no chefe (à frente)
  }
  for (const t of times) {
    const g = gapAt(t)
    if (g === null || Math.abs(g) < GAP) continue
    const sign = Math.sign(g)
    const holds = times.filter((u) => u > t && u <= t + HOLD_MS).every((u) => {
      const h = gapAt(u)
      return h !== null && Math.sign(h) === sign && Math.abs(h) >= GAP_HOLD
    })
    if (holds) return { atMs: t, ahead: g > 0 ? 'a' : 'b', gapPct: Math.round(Math.abs(g) * 10) / 10 }
  }
  return null
}

const lowerIsBetter = (a: number | null, b: number | null): Better =>
  a === null || b === null || a === b ? null : a < b ? 'a' : 'b'
const higherIsBetter = (a: number | null, b: number | null): Better =>
  a === null || b === null || a === b ? null : a > b ? 'a' : 'b'

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)

/** Vida final: kill conta como 0 (melhor que qualquer wipe) */
const finalHp = (p: PullSummary) => (p.result === 'kill' ? 0 : p.bossHpPct)

export function comparePulls(a: PullReport, b: PullReport): Comparison {
  const marks = (p: PullReport, kind: 'lust' | 'raidcd' | 'bres') => p.timeline?.marks.filter((m) => m.kind === kind) ?? []
  const lustAt = (p: PullReport) => marks(p, 'lust')[0]?.offsetMs ?? null
  const perf = (p: PullReport, f: 'damage' | 'healing') => (p.performance ? sum(p.performance.map((x) => x[f])) : null)
  const aggA = aggregatePlayers([a])
  const aggB = aggregatePlayers([b])
  const hits = (agg: typeof aggA) => sum(agg.players.map((p) => p.avoidableHits))

  const rows: CompareRow[] = [
    // Duração não tem "melhor" (wipe curto pode ser pior); fica só a informação
    { key: 'duration', a: a.durationMs, b: b.durationMs, better: null },
    { key: 'bossHp', a: finalHp(a), b: finalHp(b), better: lowerIsBetter(finalHp(a), finalHp(b)) },
    { key: 'deaths', a: a.deathCount, b: b.deathCount, better: lowerIsBetter(a.deathCount, b.deathCount) },
    // Primeira morte mais tarde = melhor; sem mortes conta como "mais tarde que qualquer uma"
    {
      key: 'firstDeath',
      a: a.firstDeath?.offsetMs ?? null,
      b: b.firstDeath?.offsetMs ?? null,
      better:
        !a.firstDeath && !b.firstDeath ? null : !a.firstDeath ? 'a' : !b.firstDeath ? 'b' : higherIsBetter(a.firstDeath.offsetMs, b.firstDeath.offsetMs)
    },
    { key: 'lust', a: lustAt(a), b: lustAt(b), better: null },
    { key: 'raidCds', a: marks(a, 'raidcd').length, b: marks(b, 'raidcd').length, better: null },
    { key: 'bres', a: marks(a, 'bres').length, b: marks(b, 'bres').length, better: null },
    { key: 'missedInterrupts', a: a.missedInterrupts, b: b.missedInterrupts, better: lowerIsBetter(a.missedInterrupts, b.missedInterrupts) },
    { key: 'avoidableHits', a: hits(aggA), b: hits(aggB), better: lowerIsBetter(hits(aggA), hits(aggB)) },
    { key: 'damage', a: perf(a, 'damage'), b: perf(b, 'damage'), better: null },
    { key: 'healing', a: perf(a, 'healing'), b: perf(b, 'healing'), better: null }
  ]

  // Mecânicas evitáveis (mesma regra da tela: sem corpo a corpo e sem dano na raide toda)
  const raidWide = new Set([...aggA.raidWide, ...aggB.raidWide].map((r) => r.ability))
  const mechHits = (p: PullReport) => {
    const m = new Map<string, number>()
    for (const x of p.mechanics) {
      if (x.spellId === 'melee' || raidWide.has(x.ability)) continue
      m.set(x.ability, (m.get(x.ability) ?? 0) + x.hits)
    }
    return m
  }
  const ma = mechHits(a)
  const mb = mechHits(b)
  const mechanics = [...new Set([...ma.keys(), ...mb.keys()])]
    .map((label) => ({ key: label, label, a: ma.get(label) ?? 0, b: mb.get(label) ?? 0 }))
    .filter((d) => d.a !== d.b)
    .sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b) || x.label.localeCompare(y.label))
    .slice(0, 6)

  // Jogadores com mais diferença em mortes e acertos evitáveis
  const byA = new Map(aggA.players.map((p) => [p.guid, p]))
  const byB = new Map(aggB.players.map((p) => [p.guid, p]))
  // Todos que aparecem em qualquer uma das duas (lista do pull, mortes ou mecânicas)
  const names = new Map([...aggB.players, ...aggA.players, ...b.players, ...a.players].map((p) => [p.guid, p.name]))
  const players = [...names.keys()]
    .map((guid) => ({
      guid,
      name: names.get(guid)!,
      deathsA: byA.get(guid)?.deaths ?? 0,
      deathsB: byB.get(guid)?.deaths ?? 0,
      hitsA: byA.get(guid)?.avoidableHits ?? 0,
      hitsB: byB.get(guid)?.avoidableHits ?? 0
    }))
    .filter((p) => p.deathsA !== p.deathsB || p.hitsA !== p.hitsB)
    .sort((x, y) => {
      const w = (p: PlayerDiff) => Math.abs(p.deathsA - p.deathsB) * 3 + Math.abs(p.hitsA - p.hitsB)
      return w(y) - w(x) || x.name.localeCompare(y.name)
    })
    .slice(0, 8)

  return {
    rows,
    divergence: findDivergence(a.timeline?.bossHp ?? [], b.timeline?.bossHp ?? []),
    mechanics,
    players
  }
}

/** Tentativa para comparar por padrão: o kill, se houver; senão o wipe com menos vida no chefe. */
export function defaultOther(current: PullSummary, attempts: PullSummary[]): PullSummary | null {
  const others = attempts.filter((p) => p.id !== current.id && p.result !== 'inProgress')
  const kill = others.find((p) => p.result === 'kill')
  if (kill) return kill
  const wipes = others.filter((p) => p.bossHpPct !== null).sort((x, y) => x.bossHpPct! - y.bossHpPct!)
  return wipes[0] ?? others[0] ?? null
}
