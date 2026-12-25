// Ritmo da dungeon / Mítica+: o tempo até cada chefe comparado com a sua melhor run da mesma dungeon.
// O combat log não traz o tempo limite da key (muda a cada temporada), então a referência é o seu histórico.
import type { RunReport, RunSummary } from './types'

export interface Split {
  name: string
  /** ms desde o início da run (da key) até o kill */
  atMs: number
}

export interface PaceRow {
  name: string
  atMs: number
  refAtMs: number | null
  /** + = atrás da referência, − = à frente */
  deltaMs: number | null
  /** Quanto o atraso mudou desde o chefe anterior (+ = perdeu tempo neste trecho) */
  segmentMs: number | null
}

/** Momento de cada kill de chefe, em ordem (precisa do horário de início de cada pull) */
export function bossSplits(run: RunReport): Split[] {
  return run.bosses
    .filter((b) => b.result === 'kill' && typeof b.startedAt === 'number')
    .map((b) => ({ name: b.name, atMs: Math.max(0, b.startedAt! + b.durationMs - run.startedAt) }))
    .sort((a, b) => a.atMs - b.atMs)
}

/**
 * Melhor run concluída da mesma dungeon (sem ser a própria): a mais rápida no mesmo nível de key;
 * sem nenhuma no mesmo nível, a mais rápida de qualquer nível.
 */
export function pickReference(run: RunSummary, runs: RunSummary[]): RunSummary | null {
  const same = runs.filter(
    (r) => r.id !== run.id && (r.kind ?? 'dungeon') === 'dungeon' && r.instanceId === run.instanceId && r.result === 'completed' && r.durationMs > 0
  )
  const fastest = (xs: RunSummary[]) => [...xs].sort((a, b) => a.durationMs - b.durationMs)[0] ?? null
  return fastest(same.filter((r) => r.keyLevel === run.keyLevel)) ?? fastest(same)
}

/** Compara os kills com os da referência (pelo nome do chefe; o mesmo chefe pode ser feito em outra ordem). */
export function comparePace(cur: Split[], ref: Split[]): PaceRow[] {
  const refAt = new Map(ref.map((s) => [s.name, s.atMs]))
  let prev: number | null = 0
  return cur.map((s) => {
    const r = refAt.get(s.name) ?? null
    const delta = r === null ? null : s.atMs - r
    const segment = delta === null || prev === null ? null : delta - prev
    prev = delta
    return { name: s.name, atMs: s.atMs, refAtMs: r, deltaMs: delta, segmentMs: segment }
  })
}

/** Trecho em que mais tempo foi perdido (null se nenhum perdeu tempo) */
export function worstSegment(rows: PaceRow[]): { index: number; row: PaceRow } | null {
  let best: { index: number; row: PaceRow } | null = null
  rows.forEach((row, index) => {
    if (row.segmentMs !== null && row.segmentMs > 0 && (!best || row.segmentMs > best.row.segmentMs!)) best = { index, row }
  })
  return best
}
