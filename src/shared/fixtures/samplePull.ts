// Relatório de pull fictício para testes (nomes inventados)
import type { PullDeath, PullReport } from '../types'

export const death = (order: number, sec: number, name: string, ability: string): PullDeath => ({
  order,
  guid: `G-${name}`,
  name,
  offsetMs: sec * 1000,
  ability,
  source: 'Chefe',
  amount: 1,
  overkill: 0,
  recap: [{ offsetMs: -1000, kind: 'heal', ability: 'Cura', source: 'Bia', amount: 1, hpPct: 50 }],
  defensives: []
})

export const players = ['Ana', 'Bia', 'Caio', 'Duda', 'Eva'].map((n) => ({ guid: `G-${n}`, name: n }))

export function pull(over: Partial<PullReport> = {}): PullReport {
  return {
    id: 'p1',
    encounterId: 1,
    encounterName: 'Nerub_enkan',
    difficultyId: 15,
    groupSize: 5,
    attempt: 2,
    startedAt: 0,
    durationMs: 31000,
    result: 'wipe',
    bossName: 'Nerub_enkan',
    bossHpPct: 34.2,
    deathCount: 2,
    firstDeath: null,
    topMechanic: null,
    missedInterrupts: 0,
    deaths: [death(1, 9, 'Ana', 'Shadow Bolt'), death(2, 26, 'Bia', 'Webs')],
    mechanics: [],
    debuffs: [],
    casts: [],
    players,
    combatants: [
      { guid: 'G-Ana', name: 'Ana', specId: 73, ilvl: 300, talentsChanged: false, auras: [[1, 'Well Fed']] },
      { guid: 'G-Bia', name: 'Bia', specId: 65, ilvl: 300, talentsChanged: false, auras: [[2, 'Flask of X'], [1, 'Well Fed']] },
      { guid: 'G-Caio', name: 'Caio', specId: 64, ilvl: 300, talentsChanged: false, auras: [] }
    ],
    timeline: { bossHp: [], marks: [{ kind: 'bres', offsetMs: 20000, name: 'Bia', ability: 'Rebirth', target: 'Ana' }] },
    ...over
  }
}
