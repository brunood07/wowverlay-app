import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseCombatantInfo, splitTop } from './combatantInfo'
import { playerPrep, summarizePrep } from './prep'
import type { Combatant } from './types'

/** Linha real de COMBATANT_INFO (Druida Restauração, timewalking), GUIDs trocados. */
const REAL = readFileSync(join(__dirname, 'fixtures', 'combatant-info.txt'), 'utf8').trim()

describe('COMBATANT_INFO', () => {
  it('divide só nas vírgulas de fora de [] e ()', () => {
    expect(splitTop('a,[1,2],(3,(4,5)),b')).toEqual(['a', '[1,2]', '(3,(4,5))', 'b'])
  })

  it('lê especialização, item level e auras de uma linha real', () => {
    const c = parseCombatantInfo(REAL)!
    expect(c.guid).toBe('Player-1-SELFSELF')
    expect(c.specId).toBe(105) // Druida Restauração
    // 16 slots sem a camisa: soma 3953 / 16
    expect(c.ilvl).toBe(247.1)
    expect(c.auraIds).toEqual([392116, 5487, 392099, 6673, 1126, 1459])
    expect(c.talentHash).toMatch(/^[0-9a-z]+$/)
  })

  it('ignora linhas que não são de jogador', () => {
    expect(parseCombatantInfo('COMBATANT_INFO,Creature-0-1,1')).toBeNull()
  })
})

const P = (name: string, specId: number, auras: [number, string | null][], extra: Partial<Combatant> = {}): Combatant => ({
  guid: `Player-1-${name}`,
  name,
  specId,
  ilvl: 280,
  talentsChanged: false,
  auras,
  ...extra
})

describe('preparação', () => {
  it('reconhece flask, comida e runa pelo nome (inglês ou português) e pelo ID', () => {
    const a = playerPrep(P('A', 64, [[431974, null], [1, 'Bem Alimentado'], [2, 'Crystallized Augment Rune']]))
    expect(a.flask).toEqual({ ok: true, name: 'Magia 431974' })
    expect(a.food).toEqual({ ok: true, name: 'Bem Alimentado' })
    expect(a.rune.ok).toBe(true)
    const b = playerPrep(P('B', 64, [[3, 'Frasco da Maestria Temperada'], [4, 'Well Fed']]))
    expect(b.flask.ok && b.food.ok).toBe(true)
    expect(b.rune.ok).toBe(false)
  })

  it('só cobra buff de raide quando a classe que aplica está no grupo', () => {
    const s = summarizePrep([
      P('Mago', 64, [[1459, 'Arcane Intellect']]),
      P('Guerreiro', 71, [[6673, 'Battle Shout']]),
      P('Ladino', 260, [[1459, 'Arcane Intellect']])
    ])
    const by = Object.fromEntries(s.buffs.map((b) => [b.buff.key, b]))
    expect(by.int.available).toBe(true)
    expect(by.int.missing.map((c) => c.name)).toEqual(['Guerreiro'])
    expect(by.ap.missing.map((c) => c.name)).toEqual(['Mago', 'Ladino'])
    expect(by.stam.available).toBe(false) // sem sacerdote
    expect(by.stam.missing).toEqual([])
    expect(s.noFlask).toHaveLength(3)
    expect(s.avgIlvl).toBe(280)
  })
})
