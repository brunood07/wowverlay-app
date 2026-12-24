import { NOTABLE_SPELLS } from './notableSpells'
import type {
  ActorStats,
  CombatSnapshot,
  DeathRecord,
  FightEvent,
  FightEventKind,
  SessionDeath,
  SpellStats
} from './types'

// Flags de unidade do combat log (COMBATLOG_OBJECT_*)
const AFFIL_MINE = 0x1
const AFFIL_PARTY = 0x2
const AFFIL_RAID = 0x4
const AFFIL_GROUP = AFFIL_MINE | AFFIL_PARTY | AFFIL_RAID
const TYPE_PLAYER = 0x400
const TYPE_PET = 0x1000
const TYPE_GUARDIAN = 0x2000

/**
 * Quantidade de parâmetros extras quando o "Advanced Combat Logging" está ligado.
 * 19 no formato atual (COMBAT_LOG_VERSION 22 / 12.x): infoGUID, ownerGUID, hp, maxHp,
 * attackPower, spellPower, armor, absorb, powerType, power, maxPower, powerCost, ...,
 * posX, posY, uiMapID, facing, level. O valor real é recalibrado em tempo de execução
 * a partir do SPELL_CAST_SUCCESS (que não tem campos após o bloco avançado).
 */
const DEFAULT_ADVANCED_PARAM_COUNT = 19
/** Sem dano envolvendo o grupo por esse tempo, o segmento (fora de encontro) é encerrado. */
export const IDLE_SEGMENT_TIMEOUT_MS = 6000
/** Golpe mais antigo que isso não é considerado "o que matou". */
const DEATH_RECAP_WINDOW_MS = 10000
const RECENT_HITS = 5
const MAX_SESSION_DEATHS = 30
/** Combate iniciado até esse tempo antes do ENCOUNTER_START é tratado como o pull do chefe. */
const PULL_WINDOW_MS = 3000
/** Lust/CDs usados até esse tempo antes do combate entram como "pré-pull". */
const PRE_PULL_WINDOW_MS = 10000
const NULL_GUID = '0000000000000000'
const GUID_RE = /^(Player|Creature|Pet|Vehicle|GameObject|Vignette)-|^0{16}$/
const MELEE_NAME = 'Corpo a corpo'

const ENVIRONMENT_NAMES: Record<string, string> = {
  Falling: 'Queda',
  Drowning: 'Afogamento',
  Fatigue: 'Fadiga',
  Fire: 'Fogo',
  Lava: 'Lava',
  Slime: 'Lodo'
}

/**
 * Índice do primeiro campo após os prefixos de cada evento.
 * Base: evento, srcGUID, srcName, srcFlags, srcRaidFlags, dstGUID, dstName, dstFlags, dstRaidFlags (9 campos).
 * Prefixo SPELL/RANGE: spellId, spellName, spellSchool (+3).
 */
const DAMAGE_PREFIX_END: Record<string, number> = {
  SWING_DAMAGE: 9,
  SPELL_DAMAGE: 12,
  SPELL_PERIODIC_DAMAGE: 12,
  RANGE_DAMAGE: 12,
  DAMAGE_SHIELD: 12
}
/**
 * Dano "de suporte" (Evoker Augmentation): o dano de um aliado que veio dos buffs do Evoker.
 * O evento normal já contou esse valor para o aliado; aqui ele é transferido ao Evoker
 * (GUID no último campo), como fazem Details!/Warcraft Logs.
 */
const SUPPORT_PREFIX_END: Record<string, number> = {
  SPELL_DAMAGE_SUPPORT: 12,
  SPELL_PERIODIC_DAMAGE_SUPPORT: 12,
  RANGE_DAMAGE_SUPPORT: 12,
  SWING_DAMAGE_LANDED_SUPPORT: 9
}
const HEAL_PREFIX_END: Record<string, number> = {
  SPELL_HEAL: 12,
  SPELL_PERIODIC_HEAL: 12
}

export interface LogEvent {
  /** Timestamp em ms (monotônico dentro do log). */
  time: number
  event: string
  /** Linha sem o timestamp, começando pelo nome do evento. */
  body: string
}

const TS_RE = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(\d{1,2}):(\d{2}):(\d{2})\.(\d+)/

/** Aceita "12/24/2026 21:15:03.1234-3" (formato atual) e "12/24 21:15:03.123" (antigo). */
export function parseTimestamp(ts: string, fallbackYear: number): number | null {
  const m = TS_RE.exec(ts)
  if (!m) return null
  const year = m[3] ? Number(m[3]) : fallbackYear
  const ms = Math.round(Number(`0.${m[7]}`) * 1000)
  return Date.UTC(year, Number(m[1]) - 1, Number(m[2]), Number(m[4]), Number(m[5]), Number(m[6]), ms)
}

export function parseLine(line: string, fallbackYear = new Date().getFullYear()): LogEvent | null {
  const sep = line.indexOf('  ')
  if (sep < 0) return null
  const time = parseTimestamp(line.slice(0, sep), fallbackYear)
  if (time === null) return null
  const body = line.slice(sep + 2)
  const comma = body.indexOf(',')
  const event = (comma < 0 ? body : body.slice(0, comma)).trim()
  return { time, event, body }
}

/** Divide uma linha CSV do combat log respeitando campos entre aspas. */
export function splitCsv(s: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inQuotes) {
      if (c === '"') inQuotes = false
      else cur += c
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      out.push(cur)
      cur = ''
    } else {
      cur += c
    }
  }
  out.push(cur)
  return out
}

/** "Nome-Reino-US" -> "Nome" */
export function shortName(name: string): string {
  return name.split('-')[0] || name
}

const hex = (s: string | undefined): number => (s ? parseInt(s, 16) || 0 : 0)
const num = (s: string | undefined): number => {
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}
const isGuid = (s: string | undefined): boolean => GUID_RE.test(s ?? '')

// ---------- Acumuladores internos ----------

interface SpellAcc {
  name: string
  damage: number
  hits: number
  crits: number
}

interface ActorAcc {
  damage: number
  healing: number
  overhealing: number
  damageTaken: number
  interrupts: number
  dispels: number
  deaths: number
  spells: Map<string, SpellAcc>
}

interface Hit {
  time: number
  source: string
  ability: string
  amount: number
}

interface DeathAcc {
  guid: string
  time: number
  ability: string
  source: string
  amount: number
}

interface EventAcc {
  kind: Exclude<FightEventKind, 'death'>
  time: number
  guid: string
  ability: string
  target?: string
}

/** Primeiro contato do grupo com um inimigo (candidato a "quem puxou"). */
interface Contact {
  time: number
  guid: string
  ability: string
}

interface Segment {
  name: string | null
  start: number
  end: number
  isEncounter: boolean
  result: 'kill' | 'wipe' | null
  actors: Map<string, ActorAcc>
  deaths: DeathAcc[]
  events: EventAcc[]
}

function newSegment(name: string | null, time: number, isEncounter: boolean): Segment {
  return { name, start: time, end: time, isEncounter, result: null, actors: new Map(), deaths: [], events: [] }
}

function newActor(): ActorAcc {
  return { damage: 0, healing: 0, overhealing: 0, damageTaken: 0, interrupts: 0, dispels: 0, deaths: 0, spells: new Map() }
}

/**
 * Consome linhas do combat log e mantém estatísticas do segmento atual
 * (luta de chefe ou "pack" de mobs) e do último segmento encerrado.
 */
export class CombatTracker {
  private names = new Map<string, string>()
  /** GUID do pet/guardião -> GUID do dono */
  private owners = new Map<string, string>()
  private recentHits = new Map<string, Hit[]>()
  /** Encontro começou sem contato prévio: o próximo contato é o pull. */
  private pendingPull = false
  /** Lust/CDs usados fora de combate, aguardando o próximo segmento. */
  private preEvents: EventAcc[] = []
  private meGuid: string | null = null
  private advancedCount = DEFAULT_ADVANCED_PARAM_COUNT
  private current: Segment | null = null
  private last: Segment | null = null
  /** Timestamp da linha mais recente do log (o "agora" do log). */
  private lastLogTime = 0
  /** O arquivo parou de crescer por um tempo (relógio de parede). Só afeta a exibição. */
  private clockIdle = false
  private sessionDeaths: (DeathAcc & { segmentName: string; offsetMs: number })[] = []

  handleLine(line: string): void {
    const ev = parseLine(line)
    if (ev) this.handleEvent(ev)
  }

  handleEvent(ev: LogEvent): void {
    if (ev.time > this.lastLogTime) this.lastLogTime = ev.time
    this.clockIdle = false

    switch (ev.event) {
      case 'ENCOUNTER_START': {
        // ENCOUNTER_START,encounterID,"name",difficultyID,groupSize,instanceID
        const f = splitCsv(ev.body)
        const name = f[2] || 'Encontro'
        const prev = this.current
        if (prev && !prev.isEncounter && ev.time - prev.start <= PULL_WINDOW_MS) {
          // O combate que acabou de começar é o pull do chefe: vira o encontro
          // (mantém o dano do pull e quem puxou).
          prev.isEncounter = true
          prev.name = name
          return
        }
        this.closeSegment()
        const seg = (this.current = newSegment(name, ev.time, true))
        this.pendingPull = true
        this.attachPreEvents(seg)
        return
      }
      case 'ENCOUNTER_END': {
        // ENCOUNTER_END,encounterID,"name",difficultyID,groupSize,success,fightTime
        const f = splitCsv(ev.body)
        if (this.current?.isEncounter) {
          this.current.result = f[5] === '1' ? 'kill' : 'wipe'
          this.current.end = Math.max(this.current.end, ev.time)
        }
        this.closeSegment()
        return
      }
      case 'SPELL_SUMMON': {
        const f = splitCsv(ev.body)
        const flags = hex(f[3])
        if (!(flags & AFFIL_GROUP) || !f[5]) return
        if (flags & TYPE_PLAYER) this.notePlayer(f[1], f[2], flags)
        this.owners.set(f[5], this.resolveOwner(f[1]))
        return
      }
      case 'UNIT_DIED':
        return this.onUnitDied(ev, splitCsv(ev.body))
      case 'SPELL_INTERRUPT':
        return this.onCount(ev, splitCsv(ev.body), 'interrupts')
      case 'SPELL_DISPEL':
      case 'SPELL_STOLEN':
        return this.onCount(ev, splitCsv(ev.body), 'dispels')
      case 'SPELL_ABSORBED':
        return this.onAbsorb(ev, splitCsv(ev.body))
      case 'ENVIRONMENTAL_DAMAGE':
        return this.onEnvironmental(ev, splitCsv(ev.body))
      case 'SPELL_CAST_SUCCESS':
        return this.onCast(ev, splitCsv(ev.body))
      case 'SPELL_RESURRECT':
        return this.onResurrect(ev, splitCsv(ev.body))
    }

    const dmg = DAMAGE_PREFIX_END[ev.event]
    if (dmg !== undefined) return this.onDamage(ev, splitCsv(ev.body), dmg)
    const support = SUPPORT_PREFIX_END[ev.event]
    if (support !== undefined) return this.onSupport(ev, splitCsv(ev.body), support)
    const heal = HEAL_PREFIX_END[ev.event]
    if (heal !== undefined) return this.onHeal(ev, splitCsv(ev.body), heal)
  }

  /**
   * Chamado periodicamente com o tempo desde a última linha lida.
   * O WoW grava o log em blocos, então o arquivo pode ficar parado vários segundos
   * no meio de uma luta: aqui o combate só deixa de aparecer "ao vivo". Ele só é
   * encerrado de fato pelo tempo do próprio log (ver activeSegment), assim uma luta
   * não é partida em pedaços quando o bloco atrasado chega.
   */
  expireIfIdle(msSinceLastLine: number): void {
    if (msSinceLastLine > IDLE_SEGMENT_TIMEOUT_MS) this.clockIdle = true
  }

  private isLive(seg: Segment): boolean {
    if (seg !== this.current) return false
    if (seg.isEncounter) return true
    return !this.clockIdle && this.lastLogTime - seg.end <= IDLE_SEGMENT_TIMEOUT_MS
  }

  snapshot(): CombatSnapshot {
    const nameOf = (guid: string) => shortName(this.names.get(guid) ?? 'Desconhecido')
    const recentDeaths: SessionDeath[] = this.sessionDeaths
      .map((d) => ({
        guid: d.guid,
        name: nameOf(d.guid),
        isMe: d.guid === this.meGuid,
        offsetMs: d.offsetMs,
        ability: d.ability,
        source: d.source,
        amount: d.amount,
        segmentName: d.segmentName,
        agoMs: Math.max(0, this.lastLogTime - d.time)
      }))
      .reverse()

    const seg = this.current ?? this.last
    if (!seg) return { segment: null, actors: [], deaths: [], mySpells: [], events: [], recentDeaths }

    const durationMs = Math.max(1000, seg.end - seg.start)

    const actors: ActorStats[] = []
    for (const [guid, a] of seg.actors) {
      actors.push({
        guid,
        name: nameOf(guid),
        isMe: guid === this.meGuid,
        damage: a.damage,
        healing: a.healing,
        overhealing: a.overhealing,
        damageTaken: a.damageTaken,
        interrupts: a.interrupts,
        dispels: a.dispels,
        deaths: a.deaths
      })
    }
    actors.sort((x, y) => y.damage - x.damage)

    const deaths: DeathRecord[] = seg.deaths.map((d) => ({
      guid: d.guid,
      name: nameOf(d.guid),
      isMe: d.guid === this.meGuid,
      offsetMs: Math.max(0, d.time - seg.start),
      ability: d.ability,
      source: d.source,
      amount: d.amount
    }))

    const mine = this.meGuid ? seg.actors.get(this.meGuid) : undefined
    const mySpells: SpellStats[] = mine
      ? [...mine.spells].map(([key, s]) => ({ key, ...s })).sort((x, y) => y.damage - x.damage)
      : []

    const events: FightEvent[] = [
      ...seg.events.map((e) => ({
        kind: e.kind,
        offsetMs: e.time - seg.start,
        name: nameOf(e.guid),
        isMe: e.guid === this.meGuid,
        ability: e.ability,
        target: e.target ? shortName(e.target) : undefined
      })),
      ...deaths.map((d) => ({
        kind: 'death' as const,
        offsetMs: d.offsetMs,
        name: d.name,
        isMe: d.isMe,
        ability: d.ability
      }))
    ].sort((a, b) => a.offsetMs - b.offsetMs)

    return {
      segment: {
        name: seg.name ?? 'Combate',
        durationMs,
        active: this.isLive(seg),
        isEncounter: seg.isEncounter,
        result: seg.result
      },
      actors,
      deaths,
      mySpells,
      events,
      recentDeaths
    }
  }

  // ---------- Handlers ----------

  /** Índice do primeiro campo do sufixo (após o bloco avançado, se houver). */
  private suffixStart(f: string[], prefixEnd: number): { advanced: boolean; s: number } {
    const advanced = isGuid(f[prefixEnd])
    return { advanced, s: advanced ? prefixEnd + this.advancedCount : prefixEnd }
  }

  private onDamage(ev: LogEvent, f: string[], prefixEnd: number): void {
    const { advanced, s } = this.suffixStart(f, prefixEnd)
    const amount = num(f[s])
    if (amount <= 0) return

    const srcFlags = hex(f[3])
    const dstFlags = hex(f[7])
    const isSwing = prefixEnd === 9
    const ability = isSwing ? MELEE_NAME : f[10] || '?'

    // Dano causado pelo grupo em não-aliados
    if (srcFlags & AFFIL_GROUP && !(dstFlags & AFFIL_GROUP)) {
      const actor = this.resolveSource(f, advanced, prefixEnd)
      if (actor) {
        const isPet = !(srcFlags & TYPE_PLAYER)
        const contact = { time: ev.time, guid: actor, ability: isPet ? `${ability} (pet)` : ability }
        const seg = this.openSegment(ev.time, f[6], contact)
        const acc = this.actor(seg, actor)
        acc.damage += amount

        // Sufixo: amount, baseAmount, overkill, school, resisted, blocked, absorbed, critical, glancing, crushing, [AOE|ST]
        const critical = f[s + 7] === '1'
        const key = (isPet ? 'pet:' : '') + (isSwing ? 'melee' : f[9])
        let spell = acc.spells.get(key)
        if (!spell) {
          spell = { name: isPet ? `${ability} (pet)` : ability, damage: 0, hits: 0, crits: 0 }
          acc.spells.set(key, spell)
        }
        spell.damage += amount
        spell.hits++
        if (critical) spell.crits++
      }
    }

    // Dano recebido por jogadores do grupo vindo de fora do grupo
    if (dstFlags & AFFIL_GROUP && dstFlags & TYPE_PLAYER && !(srcFlags & AFFIL_GROUP)) {
      this.onDamageTaken(ev.time, f[5], f[6], dstFlags, f[2], ability, amount, true)
    }
  }

  /** Transfere a parte do dano gerada pelos buffs do Evoker Augmentation para ele. */
  private onSupport(ev: LogEvent, f: string[], prefixEnd: number): void {
    const { s } = this.suffixStart(f, prefixEnd)
    const amount = num(f[s])
    const supporter = f[f.length - 1]
    const seg = this.activeSegment(ev.time)
    if (amount <= 0 || !seg || !supporter?.startsWith('Player-')) return
    const beneficiary = this.resolveSource(f, false, 0)
    if (!beneficiary || beneficiary === supporter) return
    const from = seg.actors.get(beneficiary)
    if (from) from.damage = Math.max(0, from.damage - amount)
    this.actor(seg, supporter).damage += amount
  }

  private onEnvironmental(ev: LogEvent, f: string[]): void {
    // ENVIRONMENTAL_DAMAGE, base(9), [advanced], environmentalType, amount, ...
    const s = isGuid(f[9]) ? 9 + this.advancedCount : 9
    const amount = num(f[s + 1])
    const dstFlags = hex(f[7])
    if (amount <= 0 || !(dstFlags & AFFIL_GROUP && dstFlags & TYPE_PLAYER)) return
    this.onDamageTaken(ev.time, f[5], f[6], dstFlags, 'Ambiente', ENVIRONMENT_NAMES[f[s]] ?? f[s], amount, false)
  }

  private onDamageTaken(
    time: number,
    guid: string,
    name: string,
    flags: number,
    source: string,
    ability: string,
    amount: number,
    /** Dano de inimigo inicia combate; dano de ambiente (queda etc.) não. */
    fromEnemy: boolean
  ): void {
    this.notePlayer(guid, name, flags)
    const seg = fromEnemy
      ? this.openSegment(time, source || null, { time, guid, ability: `atingido por ${source}` })
      : this.activeSegment(time)
    if (!seg) return
    this.actor(seg, guid).damageTaken += amount

    const hits = this.recentHits.get(guid) ?? []
    hits.push({ time, source, ability, amount })
    if (hits.length > RECENT_HITS) hits.shift()
    this.recentHits.set(guid, hits)
  }

  private onHeal(ev: LogEvent, f: string[], prefixEnd: number): void {
    const { advanced, s } = this.suffixStart(f, prefixEnd)
    const amount = num(f[s])
    if (amount <= 0) return
    const seg = this.activeSegment(ev.time)
    if (!seg) return // cura fora de combate não conta
    const actor = this.resolveSource(f, advanced, prefixEnd)
    if (!actor) return

    // Sufixo: amount, [baseAmount], overhealing, absorbed, critical
    const suffixLen = f.length - s
    const overheal = num(f[s + (suffixLen >= 5 ? 2 : 1)])
    const acc = this.actor(seg, actor)
    acc.healing += Math.max(0, amount - overheal)
    acc.overhealing += overheal
  }

  private onAbsorb(ev: LogEvent, f: string[]): void {
    // SPELL_ABSORBED, base(9), [spellId, spellName, school do ataque — ausente em melee],
    //   casterGUID, casterName, casterFlags, casterRaidFlags, absorbSpellId, absorbSpellName, absorbSchool, amount, ...
    const c = isGuid(f[9]) ? 9 : 12
    const casterGuid = f[c]
    const casterFlags = hex(f[c + 2])
    const amount = num(f[c + 7])
    if (amount <= 0 || !(casterFlags & AFFIL_GROUP)) return
    const seg = this.activeSegment(ev.time)
    if (!seg) return

    let actor: string | null = null
    if (casterFlags & TYPE_PLAYER) {
      this.notePlayer(casterGuid, f[c + 1], casterFlags)
      actor = casterGuid
    } else {
      actor = this.owners.get(casterGuid) ?? null
    }
    if (actor) this.actor(seg, actor).healing += amount
  }

  private onCount(ev: LogEvent, f: string[], field: 'interrupts' | 'dispels'): void {
    if (!(hex(f[3]) & AFFIL_GROUP)) return
    const seg = this.activeSegment(ev.time)
    if (!seg) return
    const actor = this.resolveSource(f, false, 0)
    if (actor) this.actor(seg, actor)[field]++
  }

  /** Lust e CDs de raide, reconhecidos pelo ID da magia. */
  private onCast(ev: LogEvent, f: string[]): void {
    // Calibração: SPELL_CAST_SUCCESS = base(9) + spell(3) + [bloco avançado], sem sufixo.
    if (isGuid(f[12]) && f.length > 12) this.advancedCount = f.length - 12

    const kind = NOTABLE_SPELLS.get(Number(f[9]))
    if (!kind) return
    const flags = hex(f[3])
    if (!(flags & AFFIL_GROUP)) return
    const actor = this.resolveSource(f, false, 0)
    if (!actor) return
    const isPet = !(flags & TYPE_PLAYER)
    const e: EventAcc = { kind, time: ev.time, guid: actor, ability: (f[10] || '?') + (isPet ? ' (pet)' : '') }

    const seg = this.activeSegment(ev.time)
    if (seg) {
      seg.events.push(e)
    } else {
      // Lust/CD pré-pull: guarda para anexar ao próximo combate
      this.preEvents = this.preEvents.filter((p) => p.time >= ev.time - PRE_PULL_WINDOW_MS)
      this.preEvents.push(e)
    }
  }

  /** Ressurreição durante o combate = battle res. */
  private onResurrect(ev: LogEvent, f: string[]): void {
    if (!(hex(f[3]) & AFFIL_GROUP)) return
    const seg = this.activeSegment(ev.time)
    if (!seg) return // ressurreição fora de combate não interessa
    const actor = this.resolveSource(f, false, 0)
    if (!actor) return
    seg.events.push({ kind: 'bres', time: ev.time, guid: actor, ability: f[10] || '?', target: f[6] })
  }

  private onUnitDied(ev: LogEvent, f: string[]): void {
    const guid = f[5]
    const flags = hex(f[7])
    if (!(flags & AFFIL_GROUP && flags & TYPE_PLAYER)) return
    if (f[9] === '1') return // "unconscious on death" = Feign Death, não é morte
    const seg = this.activeSegment(ev.time)
    if (!seg) return

    this.notePlayer(guid, f[6], flags)
    this.actor(seg, guid).deaths++
    const last = this.recentHits.get(guid)?.at(-1)
    const recent = last && ev.time - last.time <= DEATH_RECAP_WINDOW_MS ? last : undefined
    const death: DeathAcc = {
      guid,
      time: ev.time,
      ability: recent?.ability ?? 'Desconhecido',
      source: recent?.source ?? '',
      amount: recent?.amount ?? 0
    }
    seg.deaths.push(death)
    this.sessionDeaths.push({ ...death, segmentName: seg.name ?? 'Combate', offsetMs: ev.time - seg.start })
    if (this.sessionDeaths.length > MAX_SESSION_DEATHS) this.sessionDeaths.shift()
    seg.end = Math.max(seg.end, ev.time)
    this.recentHits.delete(guid)
  }

  // ---------- Helpers ----------

  private notePlayer(guid: string, name: string, flags: number): void {
    if (name && name !== 'nil') this.names.set(guid, name)
    if (flags & AFFIL_MINE) this.meGuid = guid
  }

  /** Quem deve receber o crédito pela ação: o jogador, ou o dono do pet/guardião. */
  private resolveSource(f: string[], advanced: boolean, prefixEnd: number): string | null {
    const flags = hex(f[3])
    if (!(flags & AFFIL_GROUP)) return null
    if (flags & TYPE_PLAYER) {
      this.notePlayer(f[1], f[2], flags)
      return f[1]
    }
    if (flags & (TYPE_PET | TYPE_GUARDIAN)) {
      const known = this.owners.get(f[1])
      if (known) return known
      // Parâmetros avançados: só valem quando descrevem a própria fonte do evento.
      if (advanced && f[prefixEnd] === f[1]) {
        const owner = f[prefixEnd + 1]
        if (owner && owner !== NULL_GUID) {
          this.owners.set(f[1], owner)
          return this.resolveOwner(owner)
        }
      }
      if (flags & AFFIL_MINE && this.meGuid) return this.meGuid
    }
    return null
  }

  private resolveOwner(guid: string): string {
    return this.owners.get(guid) ?? guid
  }

  private actor(seg: Segment, guid: string): ActorAcc {
    let a = seg.actors.get(guid)
    if (!a) {
      a = newActor()
      seg.actors.set(guid, a)
    }
    return a
  }

  /** Segmento atual, encerrando-o antes se ficou ocioso. */
  private activeSegment(time: number): Segment | null {
    if (this.current && !this.current.isEncounter && time - this.current.end > IDLE_SEGMENT_TIMEOUT_MS) {
      this.closeSegment()
    }
    return this.current
  }

  /**
   * Segmento atual, ou um novo (contato com inimigo inicia combate).
   * O contato que abre o segmento (ou o primeiro após um ENCOUNTER_START sem contato) é o pull.
   */
  private openSegment(time: number, name: string | null, contact: Contact): Segment {
    let seg = this.activeSegment(time)
    if (!seg) {
      seg = this.current = newSegment(name, time, false)
      this.addPull(seg, contact)
      this.attachPreEvents(seg)
    } else if (this.pendingPull) {
      this.addPull(seg, contact)
    }
    seg.end = Math.max(seg.end, time)
    return seg
  }

  private addPull(seg: Segment, c: Contact): void {
    seg.events.push({ kind: 'pull', time: c.time, guid: c.guid, ability: c.ability })
    this.pendingPull = false
  }

  private attachPreEvents(seg: Segment): void {
    for (const e of this.preEvents) {
      if (e.time >= seg.start - PRE_PULL_WINDOW_MS) seg.events.push(e)
    }
    this.preEvents = []
  }

  private closeSegment(): void {
    if (this.current && (this.current.actors.size > 0 || this.current.isEncounter)) this.last = this.current
    this.current = null
    this.pendingPull = false
  }
}
