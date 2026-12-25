import { describe, expect, it } from 'vitest'
import { comparePulls, defaultOther, findDivergence, hpAt } from './compare'
import { death, pull } from './fixtures/samplePull'
import type { MechanicStat, PullSummary } from './types'

const mech = (ability: string, hits: [string, number][]): MechanicStat => ({
  spellId: ability,
  ability,
  source: 'Chefe',
  hits: hits.reduce((s, [, n]) => s + n, 0),
  damage: 0,
  killingBlows: 0,
  players: hits.map(([name, n]) => ({ guid: `G-${name}`, name, hits: n, damage: n * 1000 }))
})

// Curvas: iguais até 60 s; depois A cai mais rápido (A à frente)
const curveA: [number, number][] = [[0, 100], [30_000, 80], [60_000, 60], [75_000, 50], [90_000, 40], [120_000, 25]]
const curveB: [number, number][] = [[0, 100], [30_000, 81], [60_000, 61], [75_000, 57], [90_000, 52], [100_000, 50]]

describe('onde as tentativas se separaram', () => {
  it('hpAt usa a última amostra até o instante', () => {
    expect(hpAt(curveA, 0)).toBe(100)
    expect(hpAt(curveA, 74_999)).toBe(60)
    expect(hpAt([[5000, 90]], 1000)).toBeNull()
  })

  it('acha o momento em que a vantagem fica clara e se mantém', () => {
    expect(findDivergence(curveA, curveB)).toEqual({ atMs: 75_000, ahead: 'a', gapPct: 7 })
    expect(findDivergence(curveB, curveA)).toEqual({ atMs: 75_000, ahead: 'b', gapPct: 7 })
  })

  it('pico rápido que volta não conta; curvas iguais não divergem', () => {
    const blip: [number, number][] = [[0, 100], [10_000, 90], [12_000, 80], [14_000, 89], [40_000, 70]]
    const steady: [number, number][] = [[0, 100], [10_000, 90], [12_000, 88], [14_000, 88], [40_000, 69]]
    expect(findDivergence(blip, steady)).toBeNull()
    expect(findDivergence(curveA, curveA)).toBeNull()
    expect(findDivergence([], curveA)).toBeNull()
  })
})

describe('comparar dois pulls', () => {
  const a = pull({
    id: 'a',
    attempt: 5,
    bossHpPct: 25,
    durationMs: 120_000,
    deathCount: 1,
    firstDeath: { name: 'Caio', ability: 'Escória', offsetMs: 95_000 },
    deaths: [death(1, 95, 'Caio', 'Escória')],
    missedInterrupts: 1,
    mechanics: [mech('Escória', [['Caio', 1]]), mech('Marca', [['Ana', 1]])],
    performance: [{ guid: 'G-Ana', name: 'Ana', damage: 900, healing: 100, overhealing: 0, damageTaken: 0 }],
    timeline: { bossHp: curveA, marks: [{ kind: 'lust', offsetMs: 2000, name: 'Ana', ability: 'Lust' }] }
  })
  const b = pull({
    id: 'b',
    attempt: 3,
    bossHpPct: 50,
    durationMs: 100_000,
    deathCount: 3,
    firstDeath: { name: 'Caio', ability: 'Escória', offsetMs: 40_000 },
    deaths: [death(1, 40, 'Caio', 'Escória'), death(2, 70, 'Bia', 'Marca'), death(3, 90, 'Ana', 'Escória')],
    missedInterrupts: 4,
    mechanics: [mech('Escória', [['Caio', 4], ['Ana', 2]]), mech('Marca', [['Ana', 1]])],
    performance: [{ guid: 'G-Ana', name: 'Ana', damage: 700, healing: 200, overhealing: 0, damageTaken: 0 }],
    timeline: { bossHp: curveB, marks: [] }
  })

  it('números lado a lado, com quem foi melhor', () => {
    const c = comparePulls(a, b)
    const row = (k: string) => c.rows.find((r) => r.key === k)!
    expect(row('bossHp')).toEqual({ key: 'bossHp', a: 25, b: 50, better: 'a' })
    expect(row('deaths')).toMatchObject({ a: 1, b: 3, better: 'a' })
    expect(row('firstDeath')).toMatchObject({ a: 95_000, b: 40_000, better: 'a' })
    expect(row('lust')).toMatchObject({ a: 2000, b: null, better: null })
    expect(row('missedInterrupts')).toMatchObject({ a: 1, b: 4, better: 'a' })
    expect(row('damage')).toMatchObject({ a: 900, b: 700 })
    expect(row('duration').better).toBeNull()
    expect(c.divergence).toMatchObject({ atMs: 75_000, ahead: 'a' })
  })

  it('o que mais mudou: mecânicas e jogadores', () => {
    const c = comparePulls(a, b)
    expect(c.mechanics).toEqual([{ key: 'Escória', label: 'Escória', a: 1, b: 6 }])
    // Ana: 1 morte a mais e 2 acertos a mais na B (morte pesa 3) > Caio: só 3 acertos a mais
    expect(c.players.map((p) => p.name)).toEqual(['Ana', 'Bia', 'Caio'])
    expect(c.players[0]).toMatchObject({ deathsA: 0, deathsB: 1, hitsA: 1, hitsB: 3 })
    expect(c.players[2]).toMatchObject({ hitsA: 1, hitsB: 4 })
  })

  it('kill vence qualquer wipe na vida final; sem mortes vence na primeira morte', () => {
    const kill = pull({ id: 'k', result: 'kill', bossHpPct: null, deathCount: 0, firstDeath: null, deaths: [] })
    const c = comparePulls(kill, b)
    expect(c.rows.find((r) => r.key === 'bossHp')).toMatchObject({ a: 0, better: 'a' })
    expect(c.rows.find((r) => r.key === 'firstDeath')).toMatchObject({ a: null, better: 'a' })
  })
})

describe('tentativa padrão para comparar', () => {
  const s = (id: string, result: PullSummary['result'], hp: number | null) => ({ ...pull({ id, result, bossHpPct: hp }) }) as PullSummary
  it('kill primeiro, senão o wipe com menos vida; nunca a própria nem a em andamento', () => {
    const list = [s('1', 'wipe', 60), s('2', 'wipe', 20), s('3', 'inProgress', null), s('4', 'wipe', 40)]
    expect(defaultOther(list[0]!, list)?.id).toBe('2')
    expect(defaultOther(list[1]!, list)?.id).toBe('4')
    expect(defaultOther(list[0]!, [...list, s('5', 'kill', null)])?.id).toBe('5')
    expect(defaultOther(list[0]!, [list[0]!])).toBeNull()
  })
})
