import { describe, expect, it } from 'vitest'
import type { MechanicStat, PullDeath, PullReport, PullSummary } from './types'
import { buildVerdict } from './verdict'

const death = (order: number, sec: number, name: string, ability: string, defensive = false): PullDeath => ({
  order,
  guid: `Player-1-${name}`,
  name,
  offsetMs: sec * 1000,
  ability,
  source: 'Chefe',
  amount: 1,
  overkill: 0,
  recap: [],
  defensives: defensive ? [{ offsetMs: -2000, ability: 'Muralha' }] : []
})

const mechanic = (ability: string, players: number, killingBlows = 0): MechanicStat => ({
  spellId: ability,
  ability,
  source: 'Chefe',
  hits: players,
  damage: 1,
  killingBlows,
  players: Array.from({ length: players }, (_, i) => ({ guid: `P${i}`, name: `P${i}`, hits: 1, damage: 1 }))
})

function report(over: Partial<PullReport>): PullReport {
  return {
    id: 'x',
    encounterId: 1,
    encounterName: 'Chefe',
    difficultyId: 15,
    groupSize: 10,
    attempt: 3,
    startedAt: 0,
    durationMs: 180000,
    result: 'wipe',
    bossName: 'Chefe',
    bossHpPct: 34.2,
    deathCount: 0,
    firstDeath: null,
    topMechanic: null,
    missedInterrupts: 0,
    deaths: [],
    mechanics: [],
    debuffs: [],
    casts: [],
    players: Array.from({ length: 10 }, (_, i) => ({ guid: `P${i}`, name: `P${i}` })),
    ...over
  }
}

describe('veredito do pull', () => {
  it('wipe: desmoronamento, 1ª morte, mecânica que mais matou e comparação com a melhor', () => {
    const deaths = [
      death(1, 42, 'Ana', 'Chama Sombria'),
      death(2, 150, 'Bia', 'Golpe'),
      death(3, 152, 'Caio', 'Chama Sombria'),
      death(4, 155, 'Duda', 'Chama Sombria', true),
      death(5, 160, 'Eva', 'Chama Sombria')
    ]
    const v = buildVerdict(
      report({ deaths, mechanics: [mechanic('Chama Sombria', 3, 3), mechanic('Golpe', 10, 2)] }),
      [{ id: 'best', attempt: 2, result: 'wipe', bossHpPct: 21 } as PullSummary]
    )
    expect(v.headline).toBe('Wipe com Chefe em 34,2% aos 3:00.')
    const texts = v.points.map((p) => p.text)
    expect(texts).toContain('O pull desmoronou aos 2:30: 4 mortes em 10 s, 3 delas por Chama Sombria.')
    expect(texts).toContain('1ª morte: Ana por Chama Sombria aos 0:42 (mecânica evitável, sem defensivo).')
    expect(texts).toContain('Chama Sombria matou 3 jogadores.')
    expect(texts).toContain('4 de 5 mortes sem nenhum defensivo nos 30 s anteriores.')
    expect(texts).toContain('A melhor tentativa (#2) chegou a 21%.')
    // "Golpe" acerta o grupo todo: não é evitável
    expect(texts.join(' ')).not.toMatch(/Golpe acertou/)
  })

  it('wipe curto quase sem mortes é tratado como reset', () => {
    const v = buildVerdict(report({ durationMs: 12000, deaths: [] }))
    expect(v.headline).toBe('Wipe rápido aos 0:12: provavelmente um reset.')
    expect(v.points).toEqual([])
  })

  it('kill sem mortes e melhor tentativa', () => {
    expect(buildVerdict(report({ result: 'kill', bossHpPct: 0, durationMs: 272000 })).headline).toBe('Kill em 4:32 sem mortes.')
    const best = buildVerdict(report({ bossHpPct: 10 }), [{ id: 'y', attempt: 1, result: 'wipe', bossHpPct: 30 } as PullSummary])
    expect(best.points[0]).toEqual({ tone: 'good', text: 'Melhor tentativa até agora.' })
  })

  it('aponta falta de lust e de consumíveis', () => {
    const v = buildVerdict(
      report({
        timeline: { bossHp: [], marks: [] },
        combatants: [
          { guid: 'a', name: 'Ana', specId: 64, ilvl: 280, talentsChanged: false, auras: [[1, 'Well Fed']] },
          { guid: 'b', name: 'Bia', specId: 64, ilvl: 280, talentsChanged: false, auras: [[2, 'Flask of Alchemical Chaos'], [1, 'Well Fed']] }
        ]
      })
    )
    const texts = v.points.map((p) => p.text)
    expect(texts).toContain('Nenhum lust registrado no pull.')
    expect(texts).toContain('Preparação: 1 sem flask (Ana).')
  })
})
