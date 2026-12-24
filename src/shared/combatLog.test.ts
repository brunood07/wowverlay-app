import { describe, expect, it } from 'vitest'
import { CombatTracker, parseLine, parseTimestamp, splitCsv } from './combatLog'

const ME = 'Player-3209-0A1B2C3D'
const PARTY = 'Player-3209-0F0F0F0F'
const DUMMY = 'Creature-0-3209-2552-1234-225983-00001A2B3C'
const PET = 'Pet-0-3209-2552-1234-165189-0102030405'

const meSrc = `${ME},"Aelinor-Azralon-US",0x511,0x0`
const meDst = `${ME},"Aelinor-Azralon-US",0x511,0x0`
const partySrc = `${PARTY},"Amigo-Azralon-US",0x512,0x0`
const dummy = (name = 'Training Dummy') => `${DUMMY},"${name}",0x10a48,0x0`

// 19 parâmetros do Advanced Combat Logging (formato 12.x)
const adv = (info: string, owner = '0000000000000000') =>
  `${info},${owner},3534160,3537050,0,0,1470,0,0,0,1,0,0,0,8210.03,-4353.90,2393,3.0846,90`

// Sufixo de dano com baseAmount (formato atual): amount, base, overkill, school, resisted, blocked, absorbed, crit, glancing, crushing, offhand
const dmg = (amount: number, crit = false) => `${amount},${amount},-1,1,0,0,0,${crit ? 1 : 'nil'},nil,nil,nil`

const line = (t: string, body: string) => `12/24/2026 21:15:${t}-3  ${body}`

function feed(t: CombatTracker, lines: [string, string][]) {
  for (const [time, body] of lines) t.handleLine(line(time, body))
}

describe('parse', () => {
  it('lê timestamps no formato novo e no antigo', () => {
    expect(parseTimestamp('12/24/2026 21:15:03.1234-3', 2000)).toBe(Date.UTC(2026, 11, 24, 21, 15, 3, 123))
    expect(parseTimestamp('12/24 21:15:03.500', 2025)).toBe(Date.UTC(2025, 11, 24, 21, 15, 3, 500))
  })

  it('divide CSV respeitando aspas com vírgula', () => {
    expect(splitCsv('A,"Foo, Bar",0x1')).toEqual(['A', 'Foo, Bar', '0x1'])
  })

  it('extrai nome do evento', () => {
    expect(parseLine(line('03.000', 'SPELL_DAMAGE,x'))?.event).toBe('SPELL_DAMAGE')
  })
})

describe('dano causado', () => {
  it('soma dano do jogador e calcula duração', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${meSrc},${dummy()},585,"Smite",0x2,${dmg(1000)}`],
      ['05.000', `SWING_DAMAGE,${meSrc},${dummy()},${dmg(4000)}`]
    ])
    const s = t.snapshot()
    expect(s.segment).toMatchObject({ name: 'Training Dummy', durationMs: 5000 })
    expect(s.actors).toEqual([expect.objectContaining({ name: 'Aelinor', damage: 5000, isMe: true })])
  })

  it('lê o valor correto com Advanced Combat Logging', () => {
    const t = new CombatTracker()
    t.handleLine(line('00.000', `SPELL_DAMAGE,${meSrc},${dummy()},585,"Smite",0x2,${adv(DUMMY)},4387,3168,-1,2,0,0,0,nil,nil,nil,ST`))
    expect(t.snapshot().actors[0].damage).toBe(4387)
  })

  it('linhas reais do 12.1.7 (COMBAT_LOG_VERSION 22)', () => {
    const t = new CombatTracker()
    const real = [
      // Sunfire: 2890 (normal) e 5615 (crítico)
      '12/24/2026 10:21:43.190-3  SPELL_DAMAGE,Player-1-0000AAAA,"Eu-Reino-US",0x511,0x80000000,Creature-0-4231-0-9783-243166-00002C0258,"Normal Tank Dummy",0x10a28,0x80000000,164815,"Sunfire",0x8,Creature-0-4231-0-9783-243166-00002C0258,0000000000000000,3534160,3537050,0,0,1470,0,0,0,1,0,0,0,8210.03,-4353.90,2393,3.0846,90,2890,2889,-1,8,0,0,0,nil,nil,nil,AOE',
      '12/24/2026 10:21:44.467-3  SPELL_DAMAGE,Player-1-0000AAAA,"Eu-Reino-US",0x511,0x80000000,Creature-0-4231-0-9783-243166-00002C0258,"Normal Tank Dummy",0x10a28,0x80000000,164815,"Sunfire",0x8,Creature-0-4231-0-9783-243166-00002C0258,0000000000000000,3528954,3537050,0,0,1470,0,0,0,1,0,0,0,8210.03,-4353.90,2393,3.0846,90,5615,2807,-1,8,0,0,0,1,nil,nil,AOE',
      '12/24/2026 10:21:44.467-3  SPELL_PERIODIC_DAMAGE,Player-1-0000AAAA,"Eu-Reino-US",0x511,0x80000000,Creature-0-4231-0-9783-243166-00002C0258,"Normal Tank Dummy",0x10a28,0x80000000,164815,"Sunfire",0x8,Creature-0-4231-0-9783-243166-00002C0258,0000000000000000,3534569,3537050,0,0,1470,0,0,0,1,0,0,0,8210.03,-4353.90,2393,3.0846,90,2481,2480,-1,8,0,0,0,nil,nil,nil,AOE',
      // Jogador de fora do grupo (0x518 = outsider) batendo no boneco ao lado: ignorado
      '12/24/2026 10:21:45.700-3  SWING_DAMAGE,Player-99-AAAAAAAA,"Estranho-Reino-US",0x518,0x80000000,Creature-0-4231-0-9783-238739-00002D0D50,"Squatter",0xa48,0x80000000,Player-99-AAAAAAAA,0000000000000000,170840,170840,822,329,1214,478,0,1369,0,111635,111800,0,8087.83,-4263.43,2393,4.3858,126,3752,4703,-1,1,0,0,0,nil,nil,nil',
      // Melee de jogador do grupo (bloco avançado descreve a fonte; sem AOE/ST)
      '12/24/2026 10:21:45.751-3  SWING_DAMAGE,Player-1-0000BBBB,"Tanque-Reino-US",0x512,0x80000000,Creature-0-4231-0-9783-238739-00002D0D50,"Squatter",0xa48,0x80000000,Player-1-0000BBBB,0000000000000000,170840,170840,822,329,1214,478,0,1369,0,111635,111800,0,8087.83,-4263.43,2393,4.3858,126,3752,4703,-1,1,0,0,0,nil,nil,nil',
      // Duplicata do melee pelo lado do alvo: não pode contar de novo
      '12/24/2026 10:21:45.751-3  SWING_DAMAGE_LANDED,Player-1-0000BBBB,"Tanque-Reino-US",0x512,0x80000000,Creature-0-4231-0-9783-238739-00002D0D50,"Squatter",0xa48,0x80000000,Creature-0-4231-0-9783-238739-00002D0D50,0000000000000000,301475,323513,0,0,484,0,0,0,1,0,0,0,8087.47,-4269.63,2393,1.4056,83,3752,4703,-1,1,0,0,0,nil,nil,nil',
      // Cura: 956 com 956 de overheal -> 0 efetivo; 106 sem overheal... (106,106,106 = overheal total)
      '12/24/2026 10:21:46.017-3  SPELL_HEAL,Player-1-0000BBBB,"Tanque-Reino-US",0x512,0x80000000,Player-1-0000BBBB,"Tanque-Reino-US",0x512,0x80000000,1244022,"Undying Embers",0x6,Player-1-0000BBBB,0000000000000000,170840,170840,822,329,1214,478,0,1369,0,111800,111800,0,8093.65,-4262.05,2393,4.1475,126,956,956,956,0,nil',
      '12/24/2026 10:21:46.100-3  SPELL_HEAL,Player-1-0000CCCC,"Bruxo-Reino-US",0x512,0x80000000,Player-1-0000BBBB,"Tanque-Reino-US",0x518,0x80000000,389372,"Fel Synergy",0x20,Player-1-0000BBBB,0000000000000000,481423,502872,7977,16094,4232,0,0,24106,3,200,200,0,8736.20,-4568.37,2393,3.6672,290,821,821,0,0,nil'
    ]
    real.forEach((l) => t.handleLine(l))
    const s = t.snapshot()
    expect(s.actors.find((a) => a.name === 'Eu')).toMatchObject({ damage: 2890 + 5615 + 2481, isMe: true })
    expect(s.actors.find((a) => a.name === 'Tanque')).toMatchObject({ damage: 3752, healing: 0, overhealing: 956 })
    expect(s.actors.find((a) => a.name === 'Bruxo')?.healing).toBe(821)
    expect(s.actors.find((a) => a.name === 'Estranho')).toBeUndefined()
    expect(s.mySpells).toEqual([{ key: '164815', name: 'Sunfire', damage: 10986, hits: 3, crits: 1 }])
  })

  it('recalibra o tamanho do bloco avançado pelo SPELL_CAST_SUCCESS', () => {
    const t = new CombatTracker()
    const adv17 = `${DUMMY},0000000000000000,100,100,0,0,5043,0,1,0,0,0,-1.0,2.0,2552,0.5,80`
    feed(t, [
      ['00.000', `SPELL_CAST_SUCCESS,${meSrc},${dummy()},585,"Smite",0x2,${ME},0000000000000000,100,100,0,0,5043,0,1,0,0,0,-1.0,2.0,2552,0.5,80`],
      ['00.100', `SPELL_DAMAGE,${meSrc},${dummy()},585,"Smite",0x2,${adv17},4387,4387,-1,2,0,0,0,nil,nil,nil,ST`]
    ])
    expect(t.snapshot().actors[0].damage).toBe(4387)
  })

  it('transfere dano de suporte (Augmentation) para o Evoker', () => {
    const t = new CombatTracker()
    const EVOKER = 'Player-1-0000EEEE'
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${partySrc},${dummy()},1,"Hit",0x1,${adv(DUMMY)},1000,1000,-1,1,0,0,0,nil,nil,nil,ST`],
      ['00.000', `SPELL_DAMAGE,${EVOKER},"Evoker-Reino-US",0x512,0x0,${dummy()},2,"Fire",0x4,${adv(DUMMY)},500,500,-1,4,0,0,0,nil,nil,nil,ST`],
      ['00.000', `SPELL_DAMAGE_SUPPORT,${partySrc},${dummy()},395152,"Ebon Might",0xc,${adv(DUMMY)},200,200,-1,1,0,0,0,nil,nil,nil,${EVOKER}`]
    ])
    const a = t.snapshot().actors
    expect(a.find((x) => x.name === 'Amigo')?.damage).toBe(800)
    expect(a.find((x) => x.name === 'Evoker')?.damage).toBe(700)
  })

  it('atribui pets ao dono (SPELL_SUMMON, ownerGUID da fonte e flag MINE)', () => {
    const t = new CombatTracker()
    const totem = 'Creature-0-3209-2552-1234-99999-0000AAAAAA'
    const other = 'Pet-0-3209-2552-1234-1-0000000009'
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(100)}`],
      ['01.000', `SWING_DAMAGE,${PET},"Lobo",0x1111,0x0,${dummy()},${adv(PET, ME)},${dmg(50)}`],
      ['01.500', `SPELL_SUMMON,${meSrc},${totem},"Totem",0xa28,0x0,1,"Totem",0x1`],
      ['02.000', `SPELL_DAMAGE,${totem},"Totem",0x2111,0x0,${dummy()},1,"Y",0x1,${dmg(25)}`],
      // pet "meu" sem dono conhecido nem log avançado -> vai para mim pela flag MINE
      ['02.500', `SWING_DAMAGE,${other},"Imp",0x1111,0x0,${dummy()},${dmg(10)}`]
    ])
    expect(t.snapshot().actors).toEqual([expect.objectContaining({ guid: ME, damage: 185 })])
  })

  it('não usa ownerGUID quando os parâmetros avançados descrevem o alvo', () => {
    const t = new CombatTracker()
    const strayPet = 'Pet-0-1-1-1-1-00000000FF'
    t.handleLine(line('00.000', `SWING_DAMAGE,${strayPet},"Lobo",0x1112,0x0,${dummy()},${adv(DUMMY, PARTY)},${dmg(50)}`))
    expect(t.snapshot().actors).toEqual([])
  })

  it('ignora inimigos e dano em aliados, inclui membros do grupo', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.100', `SPELL_DAMAGE,${meSrc},${meDst},1,"Self",0x1,${dmg(999)}`],
      ['00.200', `SPELL_DAMAGE,${partySrc},${dummy('Boss')},1,"Hit",0x1,${dmg(300)}`]
    ])
    const a = t.snapshot().actors
    expect(a).toHaveLength(1)
    expect(a[0]).toMatchObject({ name: 'Amigo', damage: 300, isMe: false })
  })

  it('detalha minhas habilidades com % de crítico (incluindo pet)', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${meSrc},${dummy()},585,"Smite",0x2,${dmg(100, true)}`],
      ['00.500', `SPELL_DAMAGE,${meSrc},${dummy()},585,"Smite",0x2,${dmg(100)}`],
      ['01.000', `SWING_DAMAGE,${meSrc},${dummy()},${dmg(30)}`],
      ['01.500', `SWING_DAMAGE,${PET},"Lobo",0x1111,0x0,${dummy()},${adv(PET, ME)},${dmg(40)}`]
    ])
    expect(t.snapshot().mySpells).toEqual([
      { key: '585', name: 'Smite', damage: 200, hits: 2, crits: 1 },
      { key: 'pet:melee', name: 'Corpo a corpo (pet)', damage: 40, hits: 1, crits: 0 },
      { key: 'melee', name: 'Corpo a corpo', damage: 30, hits: 1, crits: 0 }
    ])
  })
})

describe('cura', () => {
  it('conta cura efetiva (sem overheal) e escudos, só em combate', () => {
    const t = new CombatTracker()
    feed(t, [
      // fora de combate: ignorado
      ['00.000', `SPELL_HEAL,${meSrc},${meDst},2061,"Flash Heal",0x2,500,500,0,0,nil`],
      ['01.000', `SPELL_DAMAGE,${dummy()},${meDst},1,"Hit",0x1,${dmg(800)}`],
      // 1000 curados, 300 de overheal (formato com baseAmount)
      ['02.000', `SPELL_HEAL,${meSrc},${meDst},2061,"Flash Heal",0x2,1000,1000,300,0,nil`],
      // formato antigo sem baseAmount: amount, overheal, absorbed, crit
      ['02.500', `SPELL_PERIODIC_HEAL,${meSrc},${meDst},139,"Renew",0x2,200,50,0,nil`],
      // escudo absorvendo um golpe de magia (com prefixo do ataque)
      ['03.000', `SPELL_ABSORBED,${dummy()},${meDst},1,"Hit",0x1,${ME},"Aelinor-Azralon-US",0x511,0x0,17,"Power Word: Shield",0x2,400,1200,nil`],
      // escudo absorvendo melee (sem prefixo)
      ['03.500', `SPELL_ABSORBED,${dummy()},${meDst},${ME},"Aelinor-Azralon-US",0x511,0x0,17,"Power Word: Shield",0x2,100,1200,nil`]
    ])
    const me = t.snapshot().actors.find((a) => a.isMe)!
    expect(me.healing).toBe(700 + 150 + 400 + 100)
    expect(me.overhealing).toBe(350)
  })
})

describe('dano recebido, mortes, interrupções e dispels', () => {
  it('registra dano recebido e o que matou o jogador', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${meSrc},${dummy('Ulgrax')},1,"X",0x1,${dmg(100)}`],
      ['02.000', `SPELL_DAMAGE,${dummy('Ulgrax')},${meDst},4444,"Devour",0x1,${dmg(9000)}`],
      ['02.100', `UNIT_DIED,0000000000000000,nil,0x80000000,0x80000000,${meDst},0`]
    ])
    const s = t.snapshot()
    expect(s.actors[0]).toMatchObject({ damageTaken: 9000, deaths: 1 })
    expect(s.deaths).toEqual([
      expect.objectContaining({ name: 'Aelinor', isMe: true, ability: 'Devour', source: 'Ulgrax', amount: 9000, offsetMs: 2100 })
    ])
  })

  it('dano de ambiente conta como recebido em combate, mas não inicia combate', () => {
    const t = new CombatTracker()
    const fall = `ENVIRONMENTAL_DAMAGE,0000000000000000,nil,0x80000000,0x80000000,${meDst},${adv(ME)},Falling,1200,1200,0,1,0,0,0,nil,nil,nil`
    t.handleLine(line('00.000', fall))
    expect(t.snapshot().segment).toBeNull()

    feed(t, [
      ['10.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(10)}`],
      ['10.500', fall],
      ['10.600', `UNIT_DIED,0000000000000000,nil,0x80000000,0x80000000,${meDst},0`]
    ])
    const s = t.snapshot()
    expect(s.actors[0].damageTaken).toBe(1200)
    expect(s.deaths[0]).toMatchObject({ ability: 'Queda', source: 'Ambiente' })
  })

  it('conta interrupções e dispels', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${partySrc},${dummy()},1,"X",0x1,${dmg(10)}`],
      ['00.500', `SPELL_INTERRUPT,${partySrc},${dummy()},1766,"Kick",0x1,9999,"Fireball",0x4`],
      ['01.000', `SPELL_INTERRUPT,${partySrc},${dummy()},1766,"Kick",0x1,9999,"Fireball",0x4`],
      ['01.500', `SPELL_DISPEL,${meSrc},${dummy()},528,"Dispel Magic",0x2,1234,"Shield",0x2,BUFF`]
    ])
    const a = t.snapshot().actors
    expect(a.find((x) => x.name === 'Amigo')?.interrupts).toBe(2)
    expect(a.find((x) => x.isMe)?.dispels).toBe(1)
  })
})

describe('eventos da luta', () => {
  const START = 'ENCOUNTER_START,2902,"Ulgrax the Devourer",16,20,2657'

  it('pull antes do ENCOUNTER_START: quem puxou + dano do pull entra no encontro', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${partySrc},${dummy('Ulgrax')},20271,"Judgment",0x2,${dmg(500)}`],
      ['00.300', START],
      ['01.000', `SPELL_DAMAGE,${meSrc},${dummy('Ulgrax')},585,"Smite",0x2,${dmg(100)}`]
    ])
    const s = t.snapshot()
    expect(s.segment).toMatchObject({ name: 'Ulgrax the Devourer', isEncounter: true })
    expect(s.events).toEqual([expect.objectContaining({ kind: 'pull', name: 'Amigo', ability: 'Judgment', offsetMs: 0 })])
    expect(s.actors.find((a) => a.name === 'Amigo')?.damage).toBe(500)
  })

  it('pull depois do ENCOUNTER_START e aggro por ser atingido', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', START],
      ['00.800', `SPELL_DAMAGE,${dummy('Ulgrax')},${meDst},4444,"Devour",0x1,${dmg(900)}`],
      ['01.000', `SPELL_DAMAGE,${partySrc},${dummy('Ulgrax')},1,"Hit",0x1,${dmg(10)}`]
    ])
    const pulls = t.snapshot().events.filter((e) => e.kind === 'pull')
    expect(pulls).toEqual([expect.objectContaining({ name: 'Aelinor', isMe: true, ability: 'atingido por Ulgrax' })])
  })

  it('pull de pack de trash é registrado em cada segmento, com crédito ao dono do pet', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_SUMMON,${meSrc},${PET},"Lobo",0xa28,0x0,883,"Call Pet",0x1`],
      ['00.500', `SWING_DAMAGE,${PET},"Lobo",0x1111,0x0,${dummy('Gnoll')},${dmg(30)}`]
    ])
    expect(t.snapshot().events[0]).toMatchObject({ kind: 'pull', name: 'Aelinor', ability: 'Corpo a corpo (pet)' })
  })

  it('lust pré-pull, lust de pet, CD de raide e b-res', () => {
    const t = new CombatTracker()
    feed(t, [
      // Sede de Sangue 2s antes do pull (nome localizado vem do log)
      ['00.000', `SPELL_CAST_SUCCESS,${partySrc},0000000000000000,nil,0x80000000,0x80000000,2825,"Sede de Sangue",0x8`],
      ['02.000', START],
      ['02.500', `SPELL_DAMAGE,${meSrc},${dummy('Ulgrax')},585,"Smite",0x2,${dmg(100)}`],
      ['05.000', `SPELL_CAST_SUCCESS,${PET},"Lobo",0x1111,0x0,0000000000000000,nil,0x80000000,0x80000000,264667,"Fúria Primeva",0x1`],
      ['06.000', `SPELL_CAST_SUCCESS,${meSrc},0000000000000000,nil,0x80000000,0x80000000,64843,"Hino Divino",0x2`],
      // magia comum não aparece
      ['06.500', `SPELL_CAST_SUCCESS,${meSrc},${dummy('Ulgrax')},585,"Smite",0x2`],
      ['08.000', `SPELL_RESURRECT,${partySrc},${meDst},20484,"Renascimento",0x8`]
    ])
    const ev = t.snapshot().events.map((e) => [e.kind, e.offsetMs, e.name, e.ability, e.target])
    expect(ev).toEqual([
      ['lust', -2000, 'Amigo', 'Sede de Sangue', undefined],
      ['pull', 500, 'Aelinor', 'Smite', undefined],
      ['lust', 3000, 'Aelinor', 'Fúria Primeva (pet)', undefined],
      ['raidcd', 4000, 'Aelinor', 'Hino Divino', undefined],
      ['bres', 6000, 'Amigo', 'Renascimento', 'Aelinor']
    ])
  })

  it('mortes entram na linha do tempo; ressurreição fora de combate é ignorada', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_RESURRECT,${partySrc},${meDst},2006,"Ressurreição",0x2`],
      ['01.000', `SPELL_DAMAGE,${dummy('Gnoll')},${meDst},1,"Mordida",0x1,${dmg(5000)}`],
      ['01.100', `UNIT_DIED,0000000000000000,nil,0x80000000,0x80000000,${meDst},0`]
    ])
    const kinds = t.snapshot().events.map((e) => e.kind)
    expect(kinds).toEqual(['pull', 'death'])
  })
})

describe('segmentos', () => {
  it('separa por inatividade e por encontro', () => {
    const t = new CombatTracker()
    const hit = (time: string, amt: number, target = 'Dummy') =>
      t.handleLine(line(time, `SPELL_DAMAGE,${meSrc},${dummy(target)},1,"X",0x1,${dmg(amt)}`))

    hit('00.000', 100, 'Primeiro')
    hit('20.000', 200, 'Segundo') // 20s depois -> novo segmento
    expect(t.snapshot().segment?.name).toBe('Segundo')
    expect(t.snapshot().actors[0].damage).toBe(200)

    t.handleLine(line('30.000', 'ENCOUNTER_START,2902,"Ulgrax the Devourer",16,20,2657'))
    hit('31.000', 500)
    hit('50.000', 500) // sem timeout dentro de encontro
    t.handleLine(line('51.000', 'ENCOUNTER_END,2902,"Ulgrax the Devourer",16,20,1,21000'))
    const s = t.snapshot()
    expect(s.segment).toMatchObject({ name: 'Ulgrax the Devourer', active: false, result: 'kill', isEncounter: true })
    expect(s.actors[0].damage).toBe(1000)
  })

  it('expira segmento ocioso pelo relógio', () => {
    const t = new CombatTracker()
    t.handleLine(line('00.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(100)}`))
    expect(t.snapshot().segment?.active).toBe(true)
    t.expireIfIdle(7000)
    expect(t.snapshot().segment?.active).toBe(false)
  })

  it('bloco atrasado do WoW não parte a luta em duas', () => {
    const t = new CombatTracker()
    t.handleLine(line('00.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(100)}`))
    t.expireIfIdle(8000) // arquivo parado 8s (buffer do WoW)
    // chega o bloco: no tempo do log, a luta continuou 1s depois
    t.handleLine(line('01.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(100)}`))
    const s = t.snapshot()
    expect(s.segment?.active).toBe(true)
    expect(s.actors[0].damage).toBe(200)
  })

  it('combate deixa de estar ao vivo pelo tempo do log (linhas sem combate continuam chegando)', () => {
    const t = new CombatTracker()
    t.handleLine(line('00.000', `SPELL_DAMAGE,${meSrc},${dummy()},1,"X",0x1,${dmg(100)}`))
    t.handleLine(line('10.000', `SPELL_AURA_APPLIED,${meSrc},${meDst},1126,"Mark of the Wild",0x8,BUFF`))
    expect(t.snapshot().segment?.active).toBe(false)
  })

  it('mortes ficam no histórico da sessão mesmo após novos combates', () => {
    const t = new CombatTracker()
    feed(t, [
      ['00.000', `SPELL_DAMAGE,${dummy('Lince')},${meDst},1,"Mordida",0x1,${dmg(5000)}`],
      ['00.100', `UNIT_DIED,0000000000000000,nil,0x80000000,0x80000000,${meDst},0`],
      ['40.000', `SPELL_DAMAGE,${meSrc},${dummy('Boneco')},1,"X",0x1,${dmg(10)}`]
    ])
    const s = t.snapshot()
    expect(s.segment?.name).toBe('Boneco')
    expect(s.deaths).toEqual([])
    expect(s.recentDeaths).toEqual([
      expect.objectContaining({ name: 'Aelinor', ability: 'Mordida', segmentName: 'Lince', agoMs: 39900 })
    ])
  })
})
