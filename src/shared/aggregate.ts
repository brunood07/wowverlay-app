import type { PlayerAggregate, PlayerBreakdown, StatsBlock } from './types'

/** Mecânica que acerta em média ≥ esta fração do grupo é considerada inevitável (dano de raide toda). */
export const RAID_WIDE_COVERAGE = 0.8
const TOP_MECHANICS = 3

/** Agrupa pelo nome: o jogo usa vários IDs para a "mesma" mecânica (fases, dificuldades). */
const mechKey = (m: { spellId: string; ability: string }) => (m.spellId === 'melee' ? 'melee' : m.ability)

/**
 * Soma vários blocos (tentativas de um chefe, ou uma run) por jogador.
 * "Evitável" é uma heurística: ignora corpo a corpo e, se `excludeRaidWide`, as mecânicas que
 * acertam em média quase todo o grupo. Só faz sentido comparando tentativas da mesma luta;
 * numa run inteira quase tudo acaba acertando todo mundo alguma vez.
 */
export function aggregatePlayers(blocks: StatsBlock[], { excludeRaidWide = true } = {}): PlayerBreakdown {
  // 1) Cobertura média de cada mecânica (fração do grupo atingida por bloco em que apareceu)
  const coverage = new Map<string, { sum: number; blocks: number }>()
  for (const b of blocks) {
    const n = Math.max(1, b.players.length)
    const hitBy = new Map<string, Set<string>>()
    for (const m of b.mechanics) {
      const set = hitBy.get(mechKey(m)) ?? new Set<string>()
      for (const p of m.players) set.add(p.guid)
      hitBy.set(mechKey(m), set)
    }
    for (const [key, set] of hitBy) {
      const c = coverage.get(key) ?? { sum: 0, blocks: 0 }
      c.sum += Math.min(1, set.size / n)
      c.blocks++
      coverage.set(key, c)
    }
  }
  const raidWideIds = new Set<string>(['melee'])
  const raidWide: PlayerBreakdown['raidWide'] = []
  if (excludeRaidWide) {
    for (const [key, c] of coverage) {
      const avg = c.sum / c.blocks
      if (key !== 'melee' && avg >= RAID_WIDE_COVERAGE) {
        raidWideIds.add(key)
        raidWide.push({ ability: key, coveragePct: Math.round(avg * 100) })
      }
    }
  }

  // 2) Por jogador
  const acc = new Map<string, PlayerAggregate & { mech: Map<string, { ability: string; hits: number }> }>()
  const get = (guid: string, name: string) => {
    let p = acc.get(guid)
    if (!p) {
      p = {
        guid,
        name,
        pulls: 0,
        deaths: 0,
        firstDeaths: 0,
        deathsNoDefensive: 0,
        interrupts: 0,
        avoidableHits: 0,
        avoidableDamage: 0,
        topMechanics: [],
        mech: new Map()
      }
      acc.set(guid, p)
    }
    return p
  }

  for (const b of blocks) {
    for (const pl of b.players) get(pl.guid, pl.name).pulls++
    for (const d of b.deaths) {
      const p = get(d.guid, d.name)
      p.deaths++
      if (d.order === 1) p.firstDeaths++
      if (d.defensives.length === 0) p.deathsNoDefensive++
    }
    for (const c of b.casts) for (const i of c.interrupters) get(i.guid, i.name).interrupts += i.count
    for (const m of b.mechanics) {
      const key = mechKey(m)
      if (raidWideIds.has(key)) continue
      for (const mp of m.players) {
        const p = get(mp.guid, mp.name)
        p.avoidableHits += mp.hits
        p.avoidableDamage += mp.damage
        const pm = p.mech.get(key) ?? { ability: m.ability, hits: 0 }
        pm.hits += mp.hits
        p.mech.set(key, pm)
      }
    }
  }

  const players: PlayerAggregate[] = [...acc.values()]
    .map(({ mech, ...p }) => ({
      ...p,
      topMechanics: [...mech.values()].sort((a, b) => b.hits - a.hits).slice(0, TOP_MECHANICS)
    }))
    .sort((a, b) => b.avoidableHits - a.avoidableHits || b.deaths - a.deaths)

  raidWide.sort((a, b) => b.coveragePct - a.coveragePct)
  return { blocks: blocks.length, players, raidWide }
}
