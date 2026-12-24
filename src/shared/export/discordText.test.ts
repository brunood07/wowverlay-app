import { describe, expect, it } from 'vitest'
import type { PullDeath, PullReport, RunReport } from '../types'
import { aliasMap, anonymize } from './anonymize'
import { DISCORD_LIMIT, esc, groupBosses, pullText, runText } from './discordText'

const OPTS = { hideNames: false, includePrep: true }

const death = (order: number, sec: number, name: string, ability: string): PullDeath => ({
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

const players = ['Ana', 'Bia', 'Caio', 'Duda', 'Eva'].map((n) => ({ guid: `G-${n}`, name: n }))

function pull(over: Partial<PullReport> = {}): PullReport {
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

describe('texto para o Discord', () => {
  it('pull: cabeçalho, veredito, mortes, preparação e rodapé, com escape', () => {
    const t = pullText(pull(), [], OPTS)
    const lines = t.split('\n')
    expect(lines[0]).toBe('**Nerub\\_enkan #2** · Heroico · ❌ **Wipe em 34,2%** aos 0:31')
    expect(t).toContain('- 1ª morte: Ana por Shadow Bolt aos 0:09 (sem defensivo).')
    expect(t).toContain('**Mortes (2):** Ana 0:09 (Shadow Bolt) · Bia 0:26 (Webs)')
    expect(t).toContain('**Preparação:** sem flask: Ana, Caio · sem comida: Caio')
    expect(lines.at(-1)).toMatch(/^-# Gerado pelo WoWverlay/)
    expect(pullText(pull(), [], { ...OPTS, includePrep: false })).not.toContain('Preparação')
  })

  it('não passa do limite de 2000 caracteres', () => {
    const many = Array.from({ length: 200 }, (_, i) => death(i + 1, i, `Jogador${i}`, 'Uma habilidade com nome bem comprido'))
    const runBosses = Array.from({ length: 120 }, (_, i) => ({
      pullId: `p${i}`,
      name: `Chefe com um nome longo ${i}`,
      attempt: 1,
      result: 'wipe' as const,
      durationMs: 60000,
      encounterId: i,
      bossHpPct: 50
    }))
    expect(pullText(pull({ deaths: many }), [], OPTS).length).toBeLessThanOrEqual(DISCORD_LIMIT)
    const t = runText(run({ bosses: runBosses }), [], OPTS)
    expect(t.length).toBeLessThanOrEqual(DISCORD_LIMIT)
    expect(t).toContain('…')
    expect(t.split('\n').at(-1)).toMatch(/^-# Gerado/)
  })

  it('noite de raide: chefes agrupados com tentativa do kill e melhor %', () => {
    const t = runText(
      run({
        kind: 'raid',
        name: 'Liberação',
        difficultyId: 15,
        bosses: [
          { pullId: 'a', name: 'Vexie', attempt: 1, result: 'wipe', durationMs: 100000, encounterId: 1, bossHpPct: 40 },
          { pullId: 'b', name: 'Vexie', attempt: 2, result: 'wipe', durationMs: 150000, encounterId: 1, bossHpPct: 12 },
          { pullId: 'c', name: 'Vexie', attempt: 3, result: 'kill', durationMs: 200000, encounterId: 1, bossHpPct: 0 },
          { pullId: 'd', name: 'Gallywix', attempt: 1, result: 'wipe', durationMs: 60000, encounterId: 2, bossHpPct: 80 }
        ]
      }),
      [],
      OPTS
    )
    expect(t).toContain('**Noite de raide · Liberação** · Heroico · 24/12')
    expect(t).toContain('⏱ 3:00:00 · 1 kill · 3 wipes · 0 mortes')
    expect(t).toContain('- ✅ **Vexie**: kill na #3 (2 wipes, melhor 12%) · 7:30')
    expect(t).toContain('- ❌ **Gallywix**: 1 wipe, melhor 80% · 1:00')
  })

  it('run de dungeon: key, mortes por local e chefes', () => {
    const t = runText(
      run({
        keyLevel: 12,
        result: 'completed',
        deathCount: 3,
        deaths: [
          { ...death(1, 1, 'Ana', 'X'), context: 'Chefe A' },
          { ...death(2, 2, 'Bia', 'Y'), context: 'Trash' },
          { ...death(3, 3, 'Caio', 'Z'), context: 'Trash' }
        ],
        bosses: [{ pullId: 'a', name: 'Chefe A', attempt: 1, result: 'kill', durationMs: 95000, deathCount: 1 }]
      }),
      [],
      OPTS
    )
    expect(t).toContain('**Ara-Kara +12** · Mítica+ · ✅ Key concluída · 24/12')
    expect(t).toContain('3 mortes (1 em chefes, 2 no trash) · 14 pulls de trash')
    expect(t).toContain('- ✅ **Chefe A** 1:35 · 1 morte')
  })

  it('agrupa chefes na ordem do primeiro pull', () => {
    const g = groupBosses([
      { pullId: '1', name: 'B', attempt: 1, result: 'wipe', durationMs: 1, encounterId: 2 },
      { pullId: '2', name: 'A', attempt: 1, result: 'kill', durationMs: 1, encounterId: 1 },
      { pullId: '3', name: 'B', attempt: 2, result: 'kill', durationMs: 1, encounterId: 2 }
    ])
    expect(g.map((x) => [x.name, x.killedAt, x.wipes])).toEqual([
      ['B', 2, 1],
      ['A', 1, 0]
    ])
  })

  it('escapa formatação do Discord', () => {
    expect(esc('a*b_c~d|e`f>g\\')).toBe('a\\*b\\_c\\~d\\|e\\`f\\>g\\\\')
  })
})

describe('ocultar nomes', () => {
  it('troca jogadores por função e número em todo o relatório, sem mexer em inimigos', () => {
    const r = pull()
    const spec = new Map(r.combatants!.map((c) => [c.guid, c.specId]))
    const aliases = aliasMap(r.players, (g) => spec.get(g))
    expect(aliases.get('Ana')).toBe('Tanque 1')
    expect(aliases.get('Bia')).toBe('Cura 1')
    expect(aliases.get('Caio')).toBe('DPS 1')
    expect(aliases.get('Duda')).toMatch(/^Jogador/)
    const a = anonymize(r, aliases)
    expect(a.deaths[0].name).toBe('Tanque 1')
    expect(a.deaths[0].recap[0].source).toBe('Cura 1')
    expect(a.deaths[0].source).toBe('Chefe')
    expect(a.timeline!.marks[0]).toMatchObject({ name: 'Cura 1', target: 'Tanque 1' })
    expect(a.encounterName).toBe('Nerub_enkan')
    const t = pullText(a, [], OPTS)
    expect(t).not.toMatch(/Ana|Bia|Caio/)
    expect(r.deaths[0].name).toBe('Ana') // original intacto
  })

  it('sem especializações usa "Jogador N"', () => {
    expect([...aliasMap(players).values()]).toEqual(['Jogador 1', 'Jogador 2', 'Jogador 3', 'Jogador 4', 'Jogador 5'])
  })
})

function run(over: Partial<RunReport> = {}): RunReport {
  return {
    id: 'r1',
    kind: 'dungeon',
    instanceId: 1,
    name: 'Ara-Kara',
    difficultyId: 8,
    keyLevel: null,
    startedAt: Date.UTC(2026, 11, 24, 21),
    durationMs: 3 * 3600 * 1000,
    result: 'finished',
    bossesKilled: 0,
    bossPulls: 0,
    deathCount: 0,
    trashPulls: 14,
    combatMs: 0,
    outside: false,
    bosses: [],
    deaths: [],
    mechanics: [],
    debuffs: [],
    casts: [],
    players,
    ...over
  }
}
