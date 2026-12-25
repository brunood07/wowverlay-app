import { describe, expect, it } from 'vitest'
import { PullAnalyzer } from './raidAnalysis'

const TANK = 'Player-1-AAAAAAAA'
const HEAL = 'Player-1-BBBBBBBB'
const DPS = 'Player-1-CCCCCCCC'
const BOSS = 'Creature-0-1-2-3-4-0000BOSS01'
const ADD = 'Creature-0-1-2-3-5-0000ADD001'

const tank = `${TANK},"Tanque-Reino-US",0x512,0x80000000`
const heal = `${HEAL},"Curador-Reino-US",0x514,0x80000000`
const dps = `${DPS},"Eu-Reino-US",0x511,0x80000000`
const boss = `${BOSS},"Ulgrax",0x10a48,0x80000000`
const add = `${ADD},"Cria",0xa48,0x80000000`
const none = '0000000000000000,nil,0x80000000,0x80000000'

/** Bloco avançado (19) descrevendo `guid` com hp/maxHp */
const adv = (guid: string, hp: number, max: number) =>
  `${guid},0000000000000000,${hp},${max},0,0,1470,0,0,0,1,0,0,0,10.0,20.0,2393,1.0,90`
const dmg = (amount: number, overkill = -1) => `${amount},${amount},${overkill},1,0,0,0,nil,nil,nil,ST`

let clock = 0
/** Cada pull() avança a base, para cada pull ter um horário (e um id) diferente, como no jogo. */
let base = 0
const at = (sec: number, body: string) => {
  clock = sec
  const s = Math.floor(base + sec)
  const ms = Math.round((base + sec - s) * 1000)
  // vira a hora certinho (com muitos testes, os minutos passariam de 59)
  const hh = String(21 + Math.floor(s / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `12/24/2026 ${hh}:${mm}:${ss}.${String(ms).padStart(3, '0')}-3  ${body}`
}

function pull(a: PullAnalyzer, success: boolean, bossHpAtEnd: number, extra: string[] = []) {
  const lines = [
    at(0, 'ENCOUNTER_START,2902,"Ulgrax the Devourer",15,20,2657'),
    at(1, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, bossHpAtEnd, 1000)},500,500,-1,2,0,0,0,nil,nil,nil,ST`),
    ...extra,
    at(clock + 1, `ENCOUNTER_END,2902,"Ulgrax the Devourer",15,20,${success ? 1 : 0},60000`)
  ]
  lines.forEach((l) => a.handleLine(l))
  base += 300
}

describe('PullAnalyzer', () => {
  it('registra tentativas com resultado, duração e % de vida do chefe', () => {
    const a = new PullAnalyzer()
    pull(a, false, 342) // wipe com 34,2%
    pull(a, false, 120)
    pull(a, true, 0)
    const list = a.list()
    expect(list.map((p) => [p.attempt, p.result, p.bossHpPct, p.bossName])).toEqual([
      [3, 'kill', 0, 'Ulgrax'],
      [2, 'wipe', 12, 'Ulgrax'],
      [1, 'wipe', 34.2, 'Ulgrax']
    ])
    expect(list[2].durationMs).toBe(2000)
  })

  it('o chefe é a unidade hostil com mais vida máxima (não o add)', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500, [
      at(2, `SPELL_DAMAGE,${dps},${add},585,"Smite",0x2,${adv(ADD, 10, 100)},50,50,-1,2,0,0,0,nil,nil,nil,ST`)
    ])
    expect(a.list()[0]).toMatchObject({ bossName: 'Ulgrax', bossHpPct: 50 })
  })

  it('análise de morte: ordem, golpe final, overkill, recap com vida e curas, defensivos', () => {
    const a = new PullAnalyzer()
    pull(a, false, 800, [
      // tanque usa Shield Wall (aura) aos 2s
      at(2, `SPELL_AURA_APPLIED,${tank},${tank},871,"Shield Wall",0x1,BUFF`),
      // recebe golpe -> 40%
      at(3, `SPELL_DAMAGE,${boss},${tank},4444,"Devour",0x1,${adv(TANK, 400, 1000)},${dmg(600)}`),
      // é curado -> 70%
      at(3.5, `SPELL_HEAL,${heal},${tank},2061,"Flash Heal",0x2,${adv(TANK, 700, 1000)},300,300,0,0,nil`),
      // golpe final com overkill
      at(4, `SPELL_DAMAGE,${boss},${tank},4500,"Crushing Slam",0x1,${adv(TANK, 0, 1000)},${dmg(900, 200)}`),
      at(4.1, `UNIT_DIED,${none},${tank},0`),
      // DPS morre depois, sem defensivo
      at(10, `SPELL_DAMAGE,${boss},${dps},4500,"Crushing Slam",0x1,${adv(DPS, 0, 1000)},${dmg(1200, 500)}`),
      at(10.1, `UNIT_DIED,${none},${dps},0`)
    ])
    const r = a.get(a.list()[0].id)!
    expect(r.deaths.map((d) => [d.order, d.name, d.ability, d.overkill])).toEqual([
      [1, 'Tanque', 'Crushing Slam', 200],
      [2, 'Eu', 'Crushing Slam', 500]
    ])
    expect(r.firstDeath).toMatchObject({ name: 'Tanque', ability: 'Crushing Slam', offsetMs: 4100 })
    const t = r.deaths[0]
    expect(t.recap.map((x) => [x.kind, x.ability, x.amount, x.hpPct])).toEqual([
      ['hit', 'Devour', 600, 40],
      ['heal', 'Flash Heal', 300, 70],
      ['hit', 'Crushing Slam', 900, 0]
    ])
    expect(t.recap[0].offsetMs).toBe(-1100)
    expect(t.defensives).toEqual([{ offsetMs: -2100, ability: 'Shield Wall' }])
    expect(r.deaths[1].defensives).toEqual([])
  })

  it('dispells: quem tirou, quantos de quantos e quanto tempo levou', () => {
    const a = new PullAnalyzer()
    const debuff = (sec: number, who: string) => at(sec, `SPELL_AURA_APPLIED,${boss},${who},9001,"Corrupção Ígnea",0x4,DEBUFF`)
    const removed = (sec: number, who: string) => at(sec, `SPELL_AURA_REMOVED,${boss},${who},9001,"Corrupção Ígnea",0x4,DEBUFF`)
    pull(a, false, 800, [
      // tanque recebe o debuff e o curador tira 2 s depois
      debuff(2, tank),
      at(4, `SPELL_DISPEL,${heal},${tank},527,"Purify",0x2,9001,"Corrupção Ígnea",0x4,DEBUFF`),
      removed(4, tank),
      // DPS recebe e ninguém tira: expira
      debuff(5, dps),
      removed(11, dps),
      // DPS recebe de novo; curador tira em 1 s
      debuff(12, dps),
      at(13, `SPELL_DISPEL,${heal},${dps},527,"Purify",0x2,9001,"Corrupção Ígnea",0x4,DEBUFF`),
      // purge num inimigo NÃO conta
      at(14, `SPELL_DISPEL,${heal},${boss},528,"Dispel Magic",0x2,7777,"Escudo",0x2,BUFF`)
    ])
    const r = a.get(a.list()[0].id)!
    const d = r.debuffs.find((x) => x.spellId === '9001')!
    expect(d).toMatchObject({ applications: 3, dispelled: 2, dispelMs: 1500, dispellable: true })
    expect(d.dispellers).toEqual([{ guid: HEAL, name: 'Curador', count: 2 }])
  })

  it('consumíveis antes da morte: poção (pelo nome, em qualquer idioma) e pedra de vida', () => {
    const a = new PullAnalyzer()
    pull(a, false, 800, [
      // tanque bebe poção (cliente em português) e usa pedra de vida
      at(2, `SPELL_HEAL,${tank},${tank},431416,"Poção de Cura Algari",0x1,${adv(TANK, 600, 1000)},300,300,0,0,nil`),
      at(3, `SPELL_HEAL,${tank},${tank},6262,"Healthstone",0x1,${adv(TANK, 800, 1000)},200,200,0,0,nil`),
      // a cura do curador NÃO é consumível do tanque
      at(3.2, `SPELL_HEAL,${heal},${tank},2061,"Flash Heal",0x2,${adv(TANK, 900, 1000)},100,100,0,0,nil`),
      // poção que alguém "bebe" em outro (impossível, mas garante que só conta cura em si mesmo)
      at(3.3, `SPELL_HEAL,${heal},${dps},431416,"Healing Potion",0x1,${adv(DPS, 900, 1000)},100,100,0,0,nil`),
      at(4, `SPELL_DAMAGE,${boss},${tank},4500,"Crushing Slam",0x1,${adv(TANK, 0, 1000)},${dmg(1500, 200)}`),
      at(4.1, `UNIT_DIED,${none},${tank},0`),
      at(10, `SPELL_DAMAGE,${boss},${dps},4500,"Crushing Slam",0x1,${adv(DPS, 0, 1000)},${dmg(1200, 500)}`),
      at(10.1, `UNIT_DIED,${none},${dps},0`)
    ])
    const r = a.get(a.list()[0].id)!
    expect(r.deaths[0].consumables).toEqual([
      { offsetMs: -2100, kind: 'potion', ability: 'Poção de Cura Algari' },
      { offsetMs: -1100, kind: 'healthstone', ability: 'Healthstone' }
    ])
    expect(r.deaths[1].consumables).toEqual([])
  })

  it('ignora Feign Death (UNIT_DIED com unconsciousOnDeath = 1)', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500, [at(2, `UNIT_DIED,${none},${dps},1`)])
    expect(a.list()[0].deathCount).toBe(0)
  })

  it('mecânicas: quantos jogadores cada habilidade acertou, por jogador, e golpes finais', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500, [
      at(2, `SPELL_DAMAGE,${boss},${tank},777,"Onda Tóxica",0x8,${adv(TANK, 900, 1000)},${dmg(100)}`),
      at(2, `SPELL_DAMAGE,${boss},${heal},777,"Onda Tóxica",0x8,${adv(HEAL, 900, 1000)},${dmg(100)}`),
      at(2, `SPELL_DAMAGE,${boss},${dps},777,"Onda Tóxica",0x8,${adv(DPS, 900, 1000)},${dmg(100)}`),
      at(5, `SPELL_DAMAGE,${boss},${dps},777,"Onda Tóxica",0x8,${adv(DPS, 0, 1000)},${dmg(100, 50)}`),
      at(5.1, `UNIT_DIED,${none},${dps},0`),
      at(6, `SWING_DAMAGE,${boss},${tank},${adv(BOSS, 500, 1000)},${dmg(300)}`),
      at(7, `SPELL_AURA_APPLIED,${boss},${heal},888,"Marca Sombria",0x20,DEBUFF`)
    ])
    const r = a.get(a.list()[0].id)!
    const wave = r.mechanics[0]
    expect(wave).toMatchObject({ ability: 'Onda Tóxica', source: 'Ulgrax', hits: 4, damage: 400, killingBlows: 1 })
    expect(wave.players.map((p) => [p.name, p.hits])).toEqual([
      ['Eu', 2],
      ['Tanque', 1],
      ['Curador', 1]
    ])
    expect(r.mechanics.find((m) => m.spellId === 'melee')?.ability).toBe('Corpo a corpo')
    expect(r.topMechanic).toEqual({ ability: 'Onda Tóxica', players: 3 })
    expect(r.debuffs).toEqual([
      expect.objectContaining({ ability: 'Marca Sombria', applications: 1, players: [{ guid: HEAL, name: 'Curador', count: 1 }] })
    ])
  })

  it('casts: iniciados, interrompidos (por quem) e completados; interrompível por heurística', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500, [
      at(2, `SPELL_CAST_START,${add},${none},999,"Seta Sombria",0x20`),
      at(2.5, `SPELL_INTERRUPT,${tank},${add},96231,"Rebuke",0x1,999,"Seta Sombria",32`),
      at(4, `SPELL_CAST_START,${add},${none},999,"Seta Sombria",0x20`),
      at(5, `SPELL_CAST_SUCCESS,${add},${dps},999,"Seta Sombria",0x20,${adv(ADD, 50, 100)}`),
      // magia do chefe nunca interrompida: não conta como "kick perdido"
      at(6, `SPELL_CAST_START,${boss},${none},1000,"Rugido",0x1`),
      at(8, `SPELL_CAST_SUCCESS,${boss},${none},1000,"Rugido",0x1,${adv(BOSS, 500, 1000)}`),
      // instantânea (sem CAST_START) não aparece
      at(9, `SPELL_CAST_SUCCESS,${boss},${tank},1001,"Patada",0x1,${adv(BOSS, 500, 1000)}`)
    ])
    const r = a.get(a.list()[0].id)!
    expect(r.casts.map((c) => [c.ability, c.started, c.interrupted, c.completed, c.interruptible])).toEqual([
      ['Seta Sombria', 2, 1, 1, true],
      ['Rugido', 1, 0, 1, false]
    ])
    expect(r.casts[0].interrupters).toEqual([{ guid: TANK, name: 'Tanque', count: 1 }])
    expect(r.missedInterrupts).toBe(1)
  })

  it('visão por jogador do chefe: soma tentativas e ignora mecânica de raide toda', () => {
    const a = new PullAnalyzer()
    const hitAll = (t: number) =>
      [tank, heal, dps].map((who) => at(t, `SPELL_DAMAGE,${boss},${who},500,"Pulso",0x20,${dmg(50)}`))
    // tentativa 1: todos tomam Pulso (inevitável); DPS toma Poça 2x e morre primeiro sem defensivo
    pull(a, false, 500, [
      ...hitAll(2),
      at(3, `SPELL_DAMAGE,${boss},${dps},600,"Poça",0x4,${dmg(100)}`),
      at(3.5, `SPELL_DAMAGE,${boss},${dps},600,"Poça",0x4,${adv(DPS, 0, 1000)},${dmg(100, 10)}`),
      at(3.6, `UNIT_DIED,${none},${dps},0`),
      at(4, `SPELL_INTERRUPT,${tank},${add},96231,"Rebuke",0x1,999,"Seta",32`)
    ])
    // tentativa 2: Pulso de novo; curador toma Poça 1x
    pull(a, false, 300, [...hitAll(2), at(3, `SPELL_DAMAGE,${boss},${heal},600,"Poça",0x4,${dmg(100)}`)])

    const b = a.bossBreakdown(2902, 15)
    expect(b.blocks).toBe(2)
    expect(b.raidWide).toEqual([{ ability: 'Pulso', coveragePct: 100 }])
    const byName = Object.fromEntries(b.players.map((p) => [p.name, p]))
    expect(byName.Eu).toMatchObject({ pulls: 2, deaths: 1, firstDeaths: 1, deathsNoDefensive: 1, avoidableHits: 2 })
    expect(byName.Eu.topMechanics).toEqual([{ ability: 'Poça', hits: 2 }])
    expect(byName.Curador).toMatchObject({ avoidableHits: 1, deaths: 0 })
    expect(byName.Tanque).toMatchObject({ interrupts: 1, avoidableHits: 0 })
    expect(b.players[0].name).toBe('Eu') // ordenado por acertos evitáveis
  })

  it('dano e cura por jogador: pets no dono, overheal fora, escudos contam, Augmentation transferido', () => {
    const a = new PullAnalyzer()
    const PET = 'Pet-0-1-1-1-1-00000000AA'
    const EVOKER = 'Player-1-EEEEEEEE'
    pull(a, false, 500, [
      at(1.1, `SPELL_DAMAGE,${tank},${boss},20271,"Judgment",0x2,${dmg(300)}`),
      at(1.2, `SPELL_SUMMON,${dps},${PET},"Lobo",0xa28,0x0,883,"Call Pet",0x1`),
      at(1.3, `SWING_DAMAGE,${PET},"Lobo",0x1111,0x0,${boss},${dmg(200)}`),
      at(1.4, `SPELL_DAMAGE,${EVOKER},"Evoker-Reino-US",0x512,0x0,${boss},1,"Fogo",0x4,${dmg(100)}`),
      at(1.5, `SPELL_DAMAGE_SUPPORT,${tank},${boss},395152,"Ebon Might",0xc,${dmg(50).replace(',ST', `,${EVOKER}`)}`),
      at(2, `SPELL_DAMAGE,${boss},${tank},4444,"Devour",0x1,${dmg(800)}`),
      at(2.5, `SPELL_HEAL,${heal},${tank},2061,"Flash Heal",0x2,1000,1000,400,0,nil`),
      at(3, `SPELL_ABSORBED,${boss},${tank},4444,"Devour",0x1,${HEAL},"Curador-Reino-US",0x514,0x80000000,17,"Power Word: Shield",0x2,250,500,nil`)
    ])
    const perf = a.get(a.list()[0].id)!.performance!
    const by = Object.fromEntries(perf.map((p) => [p.name, p]))
    // Eu: 500 (Smite do helper) + 200 do pet
    expect(by.Eu.damage).toBe(700)
    expect(by.Tanque).toMatchObject({ damage: 250, damageTaken: 800 })
    expect(by.Evoker.damage).toBe(150)
    expect(by.Curador).toMatchObject({ healing: 600 + 250, overhealing: 400 })
    expect(perf.map((p) => p.name)).toEqual(['Eu', 'Tanque', 'Evoker', 'Curador'])
  })

  it('agrupa mecânicas pelo nome (IDs diferentes) e ignora jogador sem nome', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500, [
      at(1.5, `SPELL_DAMAGE,${tank},${boss},20271,"Judgment",0x2,${dmg(10)}`), // 2º jogador no pull
      at(2, `SPELL_DAMAGE,${boss},${dps},700,"Escaravelhos",0x20,${dmg(10)}`),
      at(3, `SPELL_DAMAGE,${boss},${dps},701,"Escaravelhos",0x20,${dmg(10)}`),
      at(4, `SPELL_DAMAGE,${boss},Player-1-DDDDDDDD,nil,0x512,0x80000000,702,"Outra",0x20,${dmg(10)}`)
    ])
    const b = a.bossBreakdown(2902, 15)
    expect(b.players.map((p) => p.name).sort()).toEqual(['Eu', 'Tanque'])
    expect(b.players[0]).toMatchObject({ name: 'Eu', topMechanics: [{ ability: 'Escaravelhos', hits: 2 }] })
  })

  it('pull em andamento aparece na lista e histórico sobrevive a reinício', () => {
    const a = new PullAnalyzer()
    pull(a, false, 500)
    a.handleLine(at(100, 'ENCOUNTER_START,2902,"Ulgrax the Devourer",15,20,2657'))
    expect(a.list().map((p) => [p.attempt, p.result])).toEqual([
      [2, 'inProgress'],
      [1, 'wipe']
    ])
    const restored = new PullAnalyzer(a.completed())
    expect(restored.list()).toHaveLength(1)
    restored.handleLine(at(200, 'ENCOUNTER_START,2902,"Ulgrax the Devourer",15,20,2657'))
    expect(restored.list()[0].attempt).toBe(2)
  })
})

describe('runs de dungeon', () => {
  const trashHit = (t: number) => at(t, `SPELL_DAMAGE,${dps},${add},585,"Smite",0x2,${dmg(100)}`)
  const feed = (a: PullAnalyzer, lines: string[]) => lines.forEach((l) => a.handleLine(l))

  it('run inteira: trash + chefes, mortes com contexto, tempo em combate e sair/voltar como fantasma', () => {
    const a = new PullAnalyzer()
    feed(a, [
      at(0, 'ZONE_CHANGE,429,"Dire Maul",24'),
      // pack 1 (trash): 0–4s
      trashHit(1),
      trashHit(4),
      at(4.5, `SPELL_DAMAGE,${add},${dps},700,"Mordida",0x1,${dmg(900)}`),
      at(4.6, `UNIT_DIED,${none},${dps},0`),
      // morreu, correu de fantasma para fora e voltou
      at(10, 'ZONE_CHANGE,0,"Feralas",0'),
      at(40, 'ZONE_CHANGE,429,"Dire Maul",24'),
      // pack 2 (trash): 50–52s
      trashHit(50),
      trashHit(52),
      // chefe
      at(60, 'ENCOUNTER_START,343,"Zevrim Thornhoof",24,5,429'),
      at(61, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, 0, 1000)},500,500,-1,2,0,0,0,nil,nil,nil,ST`),
      at(62, `SPELL_DAMAGE,${boss},${tank},4444,"Esmagar",0x1,${dmg(9000)}`),
      at(62.1, `UNIT_DIED,${none},${tank},0`),
      at(70, 'ENCOUNTER_END,343,"Zevrim Thornhoof",24,5,1,10000'),
      // sai de vez e entra em outra dungeon: fecha a run anterior
      at(80, 'ZONE_CHANGE,0,"Feralas",0'),
      at(90, 'ZONE_CHANGE,1004,"Scarlet Monastery",24')
    ])
    const runs = a.listRuns()
    expect(runs.map((r) => [r.name, r.result])).toEqual([
      ['Scarlet Monastery', 'inProgress'],
      ['Dire Maul', 'finished']
    ])
    const r = a.getRun(runs[1].id)!
    expect(r).toMatchObject({ bossesKilled: 1, bossPulls: 1, deathCount: 2, trashPulls: 2 })
    expect(r.bosses).toEqual([expect.objectContaining({ name: 'Zevrim Thornhoof', result: 'kill', attempt: 1 })])
    expect(r.deaths.map((d) => [d.name, d.context, d.ability])).toEqual([
      ['Eu', 'Trash', 'Mordida'],
      ['Tanque', 'Zevrim Thornhoof', 'Esmagar']
    ])
    // combate: pack 1 (1→4.5 = 3.5s) + pack 2 (50→52 = 2s) + chefe (61→62 = 1s)
    expect(r.combatMs).toBe(6500)
    expect(r.durationMs).toBe(80000)
  })

  it('Mítica+: CHALLENGE_MODE_START reinicia a run, END define resultado, nível e tempo oficial', () => {
    const a = new PullAnalyzer()
    feed(a, [
      at(0, 'ZONE_CHANGE,2662,"The Dawnbreaker",8'),
      trashHit(5), // antes da key começar: descartado
      at(30, 'CHALLENGE_MODE_START,"The Dawnbreaker",2662,505,12,[10,147,9]'),
      trashHit(40),
      at(100, 'CHALLENGE_MODE_END,2662,1,12,1712345,0.0,0.0')
    ])
    const [r] = a.listRuns()
    expect(r).toMatchObject({ name: 'The Dawnbreaker', keyLevel: 12, result: 'completed', durationMs: 1712345, trashPulls: 1 })
  })

  it('reler o mesmo log ao abrir o app não duplica pulls nem runs', () => {
    const session = [
      at(0, 'ZONE_CHANGE,329,"Stratholme",24'),
      trashHit(1),
      at(10, 'ENCOUNTER_START,474,"Magistrate Barthilas",24,5,329'),
      at(11, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${dmg(10)}`),
      at(20, 'ENCOUNTER_END,474,"Magistrate Barthilas",24,5,1,10000'),
      at(30, 'ENCOUNTER_START,475,"Baroness Anastari",24,5,329'),
      at(31, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${dmg(10)}`),
      at(40, 'ENCOUNTER_END,475,"Baroness Anastari",24,5,1,10000'),
      at(50, 'ZONE_CHANGE,0,"Zul\'Aman",0')
    ]
    // sessão anterior (app antigo) salvou só os pulls
    const first = new PullAnalyzer()
    feed(first, session)
    const saved = first.completed()
    expect(saved).toHaveLength(2)

    // app novo abre, carrega o histórico e relê o arquivo inteiro
    const a = new PullAnalyzer(saved)
    feed(a, session)
    expect(a.list().map((p) => [p.encounterName, p.attempt])).toEqual([
      ['Baroness Anastari', 1],
      ['Magistrate Barthilas', 1]
    ])
    const runs = a.listRuns()
    expect(runs).toHaveLength(1)
    expect(runs[0]).toMatchObject({ name: 'Stratholme', bossesKilled: 2 })
  })

  it('raide: sessão separada de dungeon, com a sequência de chefes (wipes e kill) em ordem', () => {
    const a = new PullAnalyzer()
    const bossPull = (t: number, id: number, name: string, ok: boolean, hp: number) => [
      at(t, `ENCOUNTER_START,${id},"${name}",15,20,2769`),
      at(t + 1, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, hp, 1000)},500,500,-1,2,0,0,0,nil,nil,nil,ST`),
      at(t + 30, `ENCOUNTER_END,${id},"${name}",15,20,${ok ? 1 : 0},30000`)
    ]
    feed(a, [
      at(0, 'ZONE_CHANGE,2769,"Liberation of Undermine",15'),
      trashHit(5),
      ...bossPull(100, 3009, 'Vexie', false, 420),
      ...bossPull(200, 3009, 'Vexie', true, 0),
      ...bossPull(400, 3010, 'Cauldron of Carnage', false, 610),
      at(500, 'ZONE_CHANGE,0,"Dornogal",0'),
      at(1500, 'ZONE_CHANGE,2662,"The Dawnbreaker",23') // outra instância fecha a raide
    ])
    const raid = a.listRuns().find((r) => r.kind === 'raid')!
    expect(raid).toMatchObject({ name: 'Liberation of Undermine', result: 'finished', bossPulls: 3, bossesKilled: 1 })
    const r = a.getRun(raid.id)!
    expect(r.bosses.map((b) => [b.name, b.attempt, b.result, b.bossHpPct])).toEqual([
      ['Vexie', 1, 'wipe', 42],
      ['Vexie', 2, 'kill', 0],
      ['Cauldron of Carnage', 1, 'wipe', 61]
    ])
    expect(a.listRuns().find((x) => x.name === 'The Dawnbreaker')?.kind).toBe('dungeon')
  })

  it('entrar e sair sem combate não gera run', () => {
    const a = new PullAnalyzer()
    feed(a, [at(0, 'ZONE_CHANGE,429,"Dire Maul",24'), at(5, 'ZONE_CHANGE,1004,"Scarlet Monastery",24')])
    expect(a.listRuns().map((r) => r.name)).toEqual(['Scarlet Monastery'])
  })
})

describe('preparação e linha do tempo do pull', () => {
  const info = (guid: string, spec: number, talents: string, auras: string) =>
    `COMBATANT_INFO,${guid},1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,${spec},[${talents}],(0,0,0,0),[],[${auras}],0,0,0,0`

  it('guarda especialização, auras com nome, troca de talentos, marcas e a curva de vida do chefe', () => {
    const a = new PullAnalyzer()
    // Comida aplicada antes do pull: o nome vem daqui
    a.handleLine(at(0, `SPELL_AURA_APPLIED,${dps},${dps},1305154,"Well Fed",0x1,BUFF`))
    base += 10
    pull(a, false, 900, [
      at(0.1, info(DPS, 64, '(1,2,1)', `${DPS},1305154,1,${HEAL},21562,1`)),
      at(0.2, info(TANK, 73, '(1,2,1)', '')),
      at(2, `SPELL_CAST_SUCCESS,${dps},${none},80353,"Time Warp",0x40,${adv(DPS, 100, 100)}`),
      at(3, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, 700, 1000)},${dmg(200)}`),
      at(3.5, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, 650, 1000)},${dmg(50)}`), // < 1 s: sem nova amostra
      at(5, `SPELL_RESURRECT,${heal},${tank},20484,"Rebirth",0x8`),
      at(6, `SPELL_DAMAGE,${dps},${boss},585,"Smite",0x2,${adv(BOSS, 500, 1000)},${dmg(150)}`)
    ])
    const r = a.get(a.list()[0].id)!
    expect(r.combatants).toHaveLength(2)
    const me = r.combatants!.find((c) => c.guid === DPS)!
    expect(me).toMatchObject({ name: 'Eu', specId: 64, talentsChanged: false })
    expect(me.auras).toEqual([
      [1305154, 'Well Fed'],
      [21562, null]
    ])
    expect(r.timeline!.marks.map((m) => [m.kind, m.name, m.ability, m.target])).toEqual([
      ['lust', 'Eu', 'Time Warp', undefined],
      ['bres', 'Curador', 'Rebirth', 'Tanque']
    ])
    expect(r.timeline!.bossHp).toEqual([
      [1000, 90],
      [3000, 70],
      [6000, 50]
    ])

    // Próximo pull com outros talentos para o DPS
    pull(a, false, 800, [at(0.1, info(DPS, 64, '(1,3,1)', '')), at(0.2, info(TANK, 73, '(1,2,1)', ''))])
    const next = a.get(a.list()[0].id)!
    expect(next.combatants!.find((c) => c.guid === DPS)!.talentsChanged).toBe(true)
    expect(next.combatants!.find((c) => c.guid === TANK)!.talentsChanged).toBe(false)

    // Nomes são exportados só para auras de COMBATANT_INFO e reaproveitados depois
    expect(a.exportSpellNames()).toEqual({ 1305154: 'Well Fed' })
    const b = new PullAnalyzer(a.completed())
    b.loadSpellNames({ 21562: 'Power Word: Fortitude' })
    expect(b.get(r.id)!.combatants!.find((c) => c.guid === DPS)!.auras[1]).toEqual([21562, 'Power Word: Fortitude'])
  })

  it('no kill a curva termina em 0%', () => {
    const a = new PullAnalyzer()
    pull(a, true, 0)
    expect(a.get(a.list()[0].id)!.timeline!.bossHp.at(-1)).toEqual([2000, 0])
  })
})
