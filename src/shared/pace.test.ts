import { describe, expect, it } from 'vitest'
import { bossSplits, comparePace, pickReference, worstSegment } from './pace'
import type { RunBoss, RunReport, RunSummary } from './types'

const boss = (name: string, startS: number, durS: number, result: RunBoss['result'] = 'kill'): RunBoss => ({
  pullId: `${name}-${startS}`,
  name,
  attempt: 1,
  result,
  durationMs: durS * 1000,
  startedAt: 1_000_000 + startS * 1000
})
const run = (bosses: RunBoss[]): RunReport =>
  ({ id: 'r', kind: 'dungeon', instanceId: 1, name: 'Forja', difficultyId: 8, keyLevel: 12, startedAt: 1_000_000, durationMs: 1_800_000, result: 'completed', bosses } as unknown as RunReport)

const summary = (id: string, level: number | null, durS: number, over: Partial<RunSummary> = {}): RunSummary =>
  ({ id, kind: 'dungeon', instanceId: 1, keyLevel: level, durationMs: durS * 1000, result: 'completed', startedAt: 0, ...over }) as RunSummary

describe('ritmo da dungeon', () => {
  it('tempo até cada kill, contado do início da key (wipes ficam de fora)', () => {
    const r = run([boss('A', 200, 90), boss('B', 600, 60, 'wipe'), boss('B', 700, 80), boss('C', 1400, 120)])
    expect(bossSplits(r)).toEqual([
      { name: 'A', atMs: 290_000 },
      { name: 'B', atMs: 780_000 },
      { name: 'C', atMs: 1_520_000 }
    ])
  })

  it('referência: a mais rápida no mesmo nível; senão, a mais rápida de qualquer nível', () => {
    const cur = summary('cur', 12, 2000)
    const list = [cur, summary('a', 12, 1900), summary('b', 12, 1700), summary('c', 14, 1500), summary('d', 12, 1600, { result: 'failed' }), summary('e', 12, 1200, { instanceId: 2 })]
    expect(pickReference(cur, list)?.id).toBe('b')
    expect(pickReference(summary('x', 18, 2000), list)?.id).toBe('c')
    expect(pickReference(cur, [cur])).toBeNull()
  })

  it('diferença por chefe e o trecho em que mais se perdeu tempo', () => {
    const cur = [{ name: 'A', atMs: 300_000 }, { name: 'B', atMs: 800_000 }, { name: 'C', atMs: 1_500_000 }]
    const ref = [{ name: 'A', atMs: 280_000 }, { name: 'B', atMs: 700_000 }, { name: 'C', atMs: 1_420_000 }]
    const rows = comparePace(cur, ref)
    expect(rows.map((r) => [r.deltaMs, r.segmentMs])).toEqual([
      [20_000, 20_000],
      [100_000, 80_000],
      [80_000, -20_000]
    ])
    expect(worstSegment(rows)).toMatchObject({ index: 1, row: { name: 'B' } })
  })

  it('chefe que a referência não matou fica sem comparação; ninguém atrás = sem pior trecho', () => {
    const rows = comparePace([{ name: 'Z', atMs: 100_000 }, { name: 'A', atMs: 200_000 }], [{ name: 'A', atMs: 250_000 }])
    expect(rows[0]).toMatchObject({ refAtMs: null, deltaMs: null })
    expect(rows[1]).toMatchObject({ deltaMs: -50_000, segmentMs: null })
    expect(worstSegment(rows)).toBeNull()
  })
})
