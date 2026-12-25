import { aggregatePlayers } from './aggregate'
import { parseLine, shortName, splitCsv, type LogEvent } from './combatLog'
import { parseCombatantInfo } from './combatantInfo'
import { consumableKind, DEFENSIVE_IDS, NOTABLE_SPELLS } from './notableSpells'
import type {
  Combatant,
  DebuffStat,
  EnemyCastStat,
  MechanicStat,
  PlayerBreakdown,
  PlayerPerformance,
  PullDeath,
  PullReport,
  PullSummary,
  RecapEntry,
  RunBoss,
  RunKind,
  RunReport,
  RunResult,
  RunSummary,
  StatsBlock,
  TimelineMark
} from './types'

/**
 * Análise pós-combate para raid leaders:
 *  - pulls de chefe (ENCOUNTER_START → ENCOUNTER_END)
 *  - runs de dungeon inteiras (entrada na instância → saída, ou CHALLENGE_MODE_START → END)
 * O WoW só grava o log ao fim do combate, então tudo aqui é pós-pull.
 */

const AFFIL_GROUP = 0x1 | 0x2 | 0x4
const REACTION_HOSTILE = 0x40
const TYPE_PLAYER = 0x400
const TYPE_PET = 0x1000
const TYPE_GUARDIAN = 0x2000

const DEFAULT_ADVANCED_PARAM_COUNT = 19
const GUID_RE = /^(Player|Creature|Pet|Vehicle|GameObject|Vignette)-|^0{16}$/
const MELEE_NAME = 'Corpo a corpo'

const RECAP_WINDOW_MS = 10000
const DEFENSIVE_WINDOW_MS = 30000
const RECAP_BUFFER = 40
const MAX_REPORTS = 200
const MAX_RUNS = 50
/** Intervalo mínimo entre amostras da vida do chefe na linha do tempo. */
const HP_SAMPLE_MS = 1000
/** Sem dano envolvendo o grupo por esse tempo, termina um "pull" de trash. */
const COMBAT_GAP_MS = 6000
/** Sair da instância (ex.: correr de fantasma) e voltar dentro desse tempo continua a mesma run. */
const RUN_LEAVE_TIMEOUT_MS = 15 * 60 * 1000

/** Dificuldades de dungeon (5 jogadores): Normal, Heroico, Mítica+, Mítico, Timewalking, Seguidores. */
export const DUNGEON_DIFFICULTIES = new Set([1, 2, 8, 23, 24, 150, 205])
/** Dificuldades de raide: legadas (10/25), LFR, Normal, Heroico, Mítico, Timewalking. */
export const RAID_DIFFICULTIES = new Set([3, 4, 5, 6, 7, 9, 14, 15, 16, 17, 33, 151])

function instanceKind(instanceId: number, difficultyId: number): RunKind | null {
  if (instanceId <= 0) return null
  if (DUNGEON_DIFFICULTIES.has(difficultyId)) return 'dungeon'
  if (RAID_DIFFICULTIES.has(difficultyId)) return 'raid'
  return null
}

const DAMAGE_PREFIX_END: Record<string, number> = {
  SWING_DAMAGE: 9,
  SPELL_DAMAGE: 12,
  SPELL_PERIODIC_DAMAGE: 12,
  RANGE_DAMAGE: 12,
  DAMAGE_SHIELD: 12
}
const HEAL_PREFIX_END: Record<string, number> = { SPELL_HEAL: 12, SPELL_PERIODIC_HEAL: 12 }
/** Dano de suporte (Evoker Augmentation): transferido do aliado para o Evoker (último campo). */
const SUPPORT_PREFIX_END: Record<string, number> = {
  SPELL_DAMAGE_SUPPORT: 12,
  SPELL_PERIODIC_DAMAGE_SUPPORT: 12,
  RANGE_DAMAGE_SUPPORT: 12,
  SWING_DAMAGE_LANDED_SUPPORT: 9
}
const NULL_GUID = '0000000000000000'

const hex = (s: string | undefined): number => (s ? parseInt(s, 16) || 0 : 0)
const num = (s: string | undefined): number => {
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}
const isGuid = (s: string | undefined): boolean => GUID_RE.test(s ?? '')
const isGroupPlayer = (flags: number): boolean => (flags & AFFIL_GROUP) !== 0 && (flags & TYPE_PLAYER) !== 0
const isHostileNpc = (flags: number): boolean => (flags & REACTION_HOSTILE) !== 0 && (flags & TYPE_PLAYER) === 0
const dayOf = (t: number) => Math.floor(t / 86400000)

interface RawRecap {
  time: number
  kind: 'hit' | 'heal'
  ability: string
  source: string
  amount: number
  overkill: number
  hpPct: number | null
}

/** Acumula estatísticas de um trecho de combate. Usado pelo pull de chefe e pela run. */
class StatsAcc {
  end: number
  boss: { guid: string; name: string; hp: number; maxHp: number } | null = null
  players = new Set<string>()
  deaths: PullDeath[] = []
  mechanics = new Map<
    string,
    { ability: string; source: string; hits: number; damage: number; killingBlows: number; players: Map<string, { hits: number; damage: number }> }
  >()
  debuffs = new Map<
    string,
    { ability: string; source: string; applications: number; players: Map<string, number>; dispelled: number; dispelMs: number; dispellers: Map<string, number> }
  >()
  casts = new Map<
    string,
    { ability: string; caster: string; started: number; interrupted: number; completed: number; interrupters: Map<string, number> }
  >()
  perf = new Map<string, { damage: number; healing: number; overhealing: number; damageTaken: number }>()

  constructor(public start: number) {
    this.end = start
  }

  touch(t: number): void {
    if (t > this.end) this.end = t
  }

  p(guid: string) {
    let x = this.perf.get(guid)
    if (!x) {
      x = { damage: 0, healing: 0, overhealing: 0, damageTaken: 0 }
      this.perf.set(guid, x)
    }
    return x
  }

  hit(dst: string, key: string, ability: string, source: string, amount: number): void {
    let m = this.mechanics.get(key)
    if (!m) {
      m = { ability, source, hits: 0, damage: 0, killingBlows: 0, players: new Map() }
      this.mechanics.set(key, m)
    }
    m.hits++
    m.damage += amount
    const pm = m.players.get(dst) ?? { hits: 0, damage: 0 }
    pm.hits++
    pm.damage += amount
    m.players.set(dst, pm)
  }

  debuff(spellId: string, ability: string, source: string, dst: string): void {
    let d = this.debuffs.get(spellId)
    if (!d) {
      d = { ability: ability || '?', source: source || '?', applications: 0, players: new Map(), dispelled: 0, dispelMs: 0, dispellers: new Map() }
      this.debuffs.set(spellId, d)
    }
    d.applications++
    d.players.set(dst, (d.players.get(dst) ?? 0) + 1)
  }

  /** Debuff de inimigo tirado de alguém do grupo por `who`, `ms` depois de aplicado (null = não visto aplicando) */
  dispel(spellId: string, who: string, ms: number | null): void {
    const d = this.debuffs.get(spellId)
    if (!d) return // aplicado antes do trecho começar: não entra na conta
    d.dispelled++
    if (ms !== null) d.dispelMs += ms
    d.dispellers.set(who, (d.dispellers.get(who) ?? 0) + 1)
  }

  cast(spellId: string, ability: string, caster: string) {
    let c = this.casts.get(spellId)
    if (!c) {
      c = { ability: ability || '?', caster: caster || '?', started: 0, interrupted: 0, completed: 0, interrupters: new Map() }
      this.casts.set(spellId, c)
    }
    return c
  }

  trackBoss(guid: string, name: string, hp: number, maxHp: number): void {
    // O "chefe" é a unidade hostil com mais vida máxima vista no trecho.
    if (!this.boss || this.boss.guid === guid || maxHp > this.boss.maxHp) this.boss = { guid, name, hp, maxHp }
  }

  addDeath(time: number, d: Omit<PullDeath, 'order' | 'offsetMs'>): void {
    if (d.ability !== 'Desconhecido') {
      const m = [...this.mechanics.values()].find((x) => x.ability === d.ability && x.source === d.source)
      if (m) m.killingBlows++
    }
    this.deaths.push({ ...d, order: this.deaths.length + 1, offsetMs: Math.max(0, time - this.start) })
    this.touch(time)
  }

  build(nameOf: (guid: string) => string, interruptible: Set<string>, dispellable: Set<string> = new Set()): StatsBlock {
    const mechanics: MechanicStat[] = [...this.mechanics]
      .map(([spellId, m]) => ({
        spellId,
        ability: m.ability,
        source: m.source,
        hits: m.hits,
        damage: m.damage,
        killingBlows: m.killingBlows,
        players: [...m.players]
          .map(([guid, x]) => ({ guid, name: nameOf(guid), hits: x.hits, damage: x.damage }))
          .sort((a, b) => b.hits - a.hits || b.damage - a.damage)
      }))
      .sort((a, b) => b.players.length - a.players.length || b.damage - a.damage)

    const debuffs: DebuffStat[] = [...this.debuffs]
      .map(([spellId, d]) => ({
        spellId,
        ability: d.ability,
        source: d.source,
        applications: d.applications,
        players: [...d.players].map(([guid, count]) => ({ guid, name: nameOf(guid), count })).sort((a, b) => b.count - a.count),
        dispelled: d.dispelled,
        dispelMs: d.dispelled ? Math.round(d.dispelMs / d.dispelled) : null,
        dispellable: d.dispelled > 0 || dispellable.has(spellId),
        dispellers: [...d.dispellers].map(([guid, count]) => ({ guid, name: nameOf(guid), count })).sort((a, b) => b.count - a.count)
      }))
      .sort((a, b) => b.players.length - a.players.length || b.applications - a.applications)

    const casts: EnemyCastStat[] = [...this.casts]
      .filter(([, c]) => c.started > 0 || c.interrupted > 0) // só magias com tempo de conjuração
      .map(([spellId, c]) => ({
        spellId,
        ability: c.ability,
        caster: c.caster,
        started: c.started,
        interrupted: c.interrupted,
        completed: c.completed,
        interruptible: c.interrupted > 0 || interruptible.has(spellId),
        interrupters: [...c.interrupters]
          .map(([guid, count]) => ({ guid, name: nameOf(guid), count }))
          .sort((a, b) => b.count - a.count)
      }))
      .sort((a, b) => Number(b.interruptible) - Number(a.interruptible) || b.completed - a.completed)

    const performance: PlayerPerformance[] = [...this.perf]
      .filter(([guid]) => this.players.has(guid))
      .map(([guid, x]) => ({ guid, name: nameOf(guid), ...x }))
      .sort((a, b) => b.damage - a.damage)

    return {
      deaths: this.deaths,
      mechanics,
      debuffs,
      casts,
      players: [...this.players].map((guid) => ({ guid, name: nameOf(guid) })),
      performance
    }
  }
}

interface PullState {
  id: string
  encounterId: number
  encounterName: string
  difficultyId: number
  groupSize: number
  attempt: number
  acc: StatsAcc
  /** COMBATANT_INFO do início do pull */
  combatants: Map<string, { specId: number; ilvl: number | null; talentsChanged: boolean; auraIds: number[] }>
  bossHp: [number, number][]
  marks: TimelineMark[]
}

interface RunState {
  id: string
  kind: RunKind
  instanceId: number
  name: string
  difficultyId: number
  keyLevel: number | null
  acc: StatsAcc
  bosses: RunBoss[]
  /** Saiu da instância em (tempo do log); null = dentro */
  leftAt: number | null
  /** Tempo oficial da key (CHALLENGE_MODE_END) */
  officialMs: number | null
  // segmentação de combate
  segStart: number | null
  lastCombat: number | null
  combatMs: number
  trashPulls: number
}

const missed = (casts: EnemyCastStat[]) => casts.filter((c) => c.interruptible).reduce((s, c) => s + c.completed, 0)

export class PullAnalyzer {
  private names = new Map<string, string>()
  private owners = new Map<string, string>()
  private advancedCount = DEFAULT_ADVANCED_PARAM_COUNT
  private recaps = new Map<string, RawRecap[]>()
  private defensives = new Map<string, { time: number; spellId: string; ability: string }[]>()
  /** Poções de cura e pedras de vida recentes por jogador (mesma janela dos defensivos) */
  private consumables = new Map<string, { time: number; kind: 'potion' | 'healthstone'; ability: string }[]>()
  private playerHp = new Map<string, number>()
  private meGuid: string | null = null
  private interruptible = new Set<string>()
  /** Debuffs de inimigo já dispellados alguma vez (sessão e histórico) */
  private dispellable = new Set<string>()
  /** Quando cada debuff de inimigo foi aplicado em cada jogador (para medir o tempo até o dispell) */
  private openDebuffs = new Map<string, number>()
  /** Nomes de magias vistos em auras (o COMBATANT_INFO só traz o ID) */
  private spellNames = new Map<number, string>()
  /** IDs de auras que já apareceram em algum COMBATANT_INFO (só esses nomes são salvos) */
  private combatantAuraIds = new Set<number>()
  private lastTalents = new Map<string, string>()
  private pull: PullState | null = null
  private run: RunState | null = null
  private reports: PullReport[] = []
  private runs: RunReport[] = []
  /** Incrementa a cada mudança; o processo principal usa para saber quando reenviar. */
  version = 0
  onComplete: ((report: PullReport) => void) | null = null
  onRunComplete: ((run: RunReport) => void) | null = null

  constructor(history: PullReport[] = [], runHistory: RunReport[] = []) {
    this.loadHistory(history, runHistory)
  }

  /** Carrega pulls/runs salvos (sessões anteriores) antes dos atuais. */
  loadHistory(history: PullReport[], runHistory: RunReport[] = []): void {
    for (const r of history) upsert(this.reports, r, MAX_REPORTS)
    for (const r of runHistory) upsert(this.runs, r, MAX_RUNS)
    for (const r of [...this.reports, ...this.runs]) for (const c of r.casts) if (c.interrupted > 0) this.interruptible.add(c.spellId)
    for (const r of [...this.reports, ...this.runs]) for (const d of r.debuffs) if (d.dispelled) this.dispellable.add(d.spellId)
    this.version++
  }

  handleLine(line: string): void {
    const ev = parseLine(line)
    if (ev) this.handleEvent(ev)
  }

  handleEvent(ev: LogEvent): void {
    // Run "fora da instância" há muito tempo: encerra
    if (this.run?.leftAt != null && ev.time - this.run.leftAt > RUN_LEAVE_TIMEOUT_MS) this.finishRun('finished')

    switch (ev.event) {
      case 'ENCOUNTER_START':
        return this.onEncounterStart(ev, splitCsv(ev.body))
      case 'ENCOUNTER_END':
        return this.onEncounterEnd(ev, splitCsv(ev.body))
      case 'ZONE_CHANGE':
        return this.onZoneChange(ev, splitCsv(ev.body))
      case 'CHALLENGE_MODE_START':
        return this.onChallengeStart(ev, splitCsv(ev.body))
      case 'CHALLENGE_MODE_END':
        return this.onChallengeEnd(ev, splitCsv(ev.body))
      case 'SPELL_SUMMON': {
        const f = splitCsv(ev.body)
        if (hex(f[3]) & AFFIL_GROUP && f[5]) this.owners.set(f[5], this.owners.get(f[1]) ?? f[1])
        return
      }
      case 'SPELL_CAST_SUCCESS': {
        const f = splitCsv(ev.body)
        if (isGuid(f[12]) && f.length > 12) this.advancedCount = f.length - 12
        if (this.active().length) this.onCastSuccess(ev, f)
        return
      }
      case 'SPELL_AURA_APPLIED': {
        const f = splitCsv(ev.body)
        // Nomes valem mesmo fora de combate (comida e flask costumam ser usados antes do pull)
        const id = Number(f[9])
        if (id > 0 && f[10] && f[10] !== 'nil') this.spellNames.set(id, f[10])
        if (this.active().length) this.onAuraApplied(ev, f)
        return
      }
      case 'COMBATANT_INFO':
        return this.onCombatantInfo(ev)
      case 'SPELL_RESURRECT':
        return this.onResurrect(ev, splitCsv(ev.body))
    }
    if (this.active().length === 0) return

    switch (ev.event) {
      case 'SPELL_CAST_START':
        return this.onCastStart(splitCsv(ev.body))
      case 'SPELL_INTERRUPT':
        return this.onInterrupt(splitCsv(ev.body))
      case 'UNIT_DIED':
        return this.onUnitDied(ev, splitCsv(ev.body))
      case 'SPELL_ABSORBED':
        return this.onAbsorb(splitCsv(ev.body))
      case 'SPELL_DISPEL':
        return this.onDispel(ev, splitCsv(ev.body))
      case 'SPELL_AURA_REMOVED': {
        const f = splitCsv(ev.body)
        if (f[12] === 'DEBUFF') this.openDebuffs.delete(`${f[9]}|${f[5]}`)
        return
      }
    }
    const dmg = DAMAGE_PREFIX_END[ev.event]
    if (dmg !== undefined) return this.onDamage(ev, splitCsv(ev.body), dmg)
    const support = SUPPORT_PREFIX_END[ev.event]
    if (support !== undefined) return this.onSupport(splitCsv(ev.body), support)
    const heal = HEAL_PREFIX_END[ev.event]
    if (heal !== undefined) return this.onHeal(ev, splitCsv(ev.body), heal)
  }

  // ---------- Consulta ----------

  /** Pull em andamento + pulls concluídos, mais recentes primeiro. */
  list(): PullSummary[] {
    const all = this.reports.map(summaryOfPull)
    if (this.pull) all.push(summaryOfPull(this.buildPull(this.pull, 'inProgress')))
    return all.reverse()
  }

  get(id: string): PullReport | null {
    if (this.pull?.id === id) return this.refreshPull(this.buildPull(this.pull, 'inProgress'))
    const r = this.reports.find((x) => x.id === id)
    return r ? this.refreshPull(r) : null
  }

  completed(): PullReport[] {
    return this.reports
  }

  listRuns(): RunSummary[] {
    const all = this.runs.map(summaryOfRun)
    if (this.run) all.push(summaryOfRun(this.buildRun(this.run, 'inProgress')))
    return all.reverse()
  }

  getRun(id: string): RunReport | null {
    if (this.run?.id === id) return this.refreshRun(this.buildRun(this.run, 'inProgress'))
    const r = this.runs.find((x) => x.id === id)
    return r ? this.refreshRun(r) : null
  }

  completedRuns(): RunReport[] {
    return this.runs
  }

  /** Ao fechar o app: encerra a run em aberto para ela ser salva (pull em andamento é descartado). */
  flush(): void {
    if (this.run) this.finishRun('finished')
  }

  /** Visão por jogador somando todas as tentativas de um chefe. */
  bossBreakdown(encounterId: number, difficultyId: number): PlayerBreakdown {
    const blocks: StatsBlock[] = this.reports.filter((r) => r.encounterId === encounterId && r.difficultyId === difficultyId)
    if (this.pull && this.pull.encounterId === encounterId && this.pull.difficultyId === difficultyId) {
      blocks.push(this.buildPull(this.pull, 'inProgress'))
    }
    return aggregatePlayers(blocks)
  }

  // ---------- Encontro ----------

  private onEncounterStart(ev: LogEvent, f: string[]): void {
    if (this.pull) this.finishPull('wipe') // ENCOUNTER_END perdido
    const encounterId = num(f[1])
    const difficultyId = num(f[3])
    const id = `${encounterId}-${difficultyId}-${ev.time}`
    // Releitura do log (ao abrir o app): o pull já pode estar no histórico — mantém o número da tentativa
    const existing = this.reports.find((r) => r.id === id)
    const attempt =
      existing?.attempt ??
      this.reports.filter(
        (r) => r.encounterId === encounterId && r.difficultyId === difficultyId && dayOf(r.startedAt) === dayOf(ev.time)
      ).length + 1
    this.pull = {
      id,
      encounterId,
      encounterName: f[2] || 'Encontro',
      difficultyId,
      groupSize: num(f[4]),
      attempt,
      acc: new StatsAcc(ev.time),
      combatants: new Map(),
      bossHp: [],
      marks: []
    }
    this.version++
  }

  private onEncounterEnd(ev: LogEvent, f: string[]): void {
    if (!this.pull || num(f[1]) !== this.pull.encounterId) return
    for (const a of this.active()) a.touch(ev.time)
    this.finishPull(f[5] === '1' ? 'kill' : 'wipe')
  }

  private finishPull(result: 'kill' | 'wipe'): void {
    if (!this.pull) return
    const report = this.buildPull(this.pull, result)
    this.pull = null
    upsert(this.reports, report, MAX_REPORTS)
    if (this.run && this.run.leftAt === null) {
      this.run.bosses.push({
        pullId: report.id,
        name: report.encounterName,
        attempt: report.attempt,
        result,
        durationMs: report.durationMs,
        encounterId: report.encounterId,
        startedAt: report.startedAt,
        bossHpPct: report.bossHpPct,
        deathCount: report.deathCount
      })
    }
    this.version++
    this.onComplete?.(report)
  }

  // ---------- Run de dungeon ----------

  private onZoneChange(ev: LogEvent, f: string[]): void {
    // ZONE_CHANGE,instanceID,"name",difficultyID
    const instanceId = num(f[1])
    const difficultyId = num(f[3])
    const kind = instanceKind(instanceId, difficultyId)
    if (this.run) {
      if (kind && instanceId === this.run.instanceId) {
        this.run.leftAt = null // voltou (ex.: depois de correr de fantasma)
        return
      }
      if (kind) {
        this.finishRun('finished')
        this.startRun(ev.time, instanceId, f[2], difficultyId, kind)
        return
      }
      if (this.run.leftAt === null) {
        this.closeCombatSegment(this.run)
        this.run.acc.touch(ev.time) // a run dura até a saída da instância
        this.run.leftAt = ev.time
        this.version++
      }
      return
    }
    if (kind) this.startRun(ev.time, instanceId, f[2], difficultyId, kind)
  }

  private onChallengeStart(ev: LogEvent, f: string[]): void {
    // CHALLENGE_MODE_START,"zoneName",instanceID,challengeModeID,keystoneLevel,[affixes]
    const instanceId = num(f[2])
    const level = num(f[4]) || null
    // A key começa depois da entrada: descarta o trecho anterior (caminhada/preparação)
    if (this.run && this.run.instanceId === instanceId && this.run.bosses.length === 0) this.run = null
    else if (this.run) this.finishRun('finished')
    this.startRun(ev.time, instanceId, f[1], 8, 'dungeon')
    this.run!.keyLevel = level
  }

  private onChallengeEnd(ev: LogEvent, f: string[]): void {
    // CHALLENGE_MODE_END,instanceID,success,keystoneLevel,totalTime(ms)
    if (!this.run || num(f[1]) !== this.run.instanceId) return
    this.run.acc.touch(ev.time)
    this.run.officialMs = num(f[4]) || null
    this.finishRun(f[2] === '1' ? 'completed' : 'failed')
  }

  private startRun(time: number, instanceId: number, name: string, difficultyId: number, kind: RunKind): void {
    this.run = {
      id: `run-${instanceId}-${difficultyId}-${time}`,
      kind,
      instanceId,
      name: name || (kind === 'raid' ? 'Raide' : 'Dungeon'),
      difficultyId,
      keyLevel: null,
      acc: new StatsAcc(time),
      bosses: [],
      leftAt: null,
      officialMs: null,
      segStart: null,
      lastCombat: null,
      combatMs: 0,
      trashPulls: 0
    }
    this.version++
  }

  private finishRun(result: RunResult): void {
    const run = this.run
    if (!run) return
    this.run = null
    // Run sem combate nenhum (só entrou e saiu): não guarda
    if (run.acc.players.size === 0 && run.bosses.length === 0) {
      this.version++
      return
    }
    const report = this.buildRun(run, result)
    upsert(this.runs, report, MAX_RUNS)
    this.version++
    this.onRunComplete?.(report)
  }

  /** Divide a run em segmentos de combate para medir tempo em combate e pulls de trash. */
  private noteCombat(time: number): void {
    const run = this.run
    if (!run || run.leftAt !== null) return
    if (run.lastCombat === null || time - run.lastCombat > COMBAT_GAP_MS) {
      this.closeCombatSegment(run)
      run.segStart = time
      if (!this.pull) run.trashPulls++
    }
    run.lastCombat = time
  }

  private closeCombatSegment(run: RunState): void {
    if (run.segStart !== null && run.lastCombat !== null) run.combatMs += run.lastCombat - run.segStart
    run.segStart = null
    run.lastCombat = null
  }

  // ---------- Handlers ----------

  /** Acumuladores que recebem eventos agora: pull de chefe e/ou run (se dentro da instância). */
  private active(): StatsAcc[] {
    const out: StatsAcc[] = []
    if (this.pull) out.push(this.pull.acc)
    if (this.run && this.run.leftAt === null) out.push(this.run.acc)
    return out
  }

  private onDamage(ev: LogEvent, f: string[], p: number): void {
    const accs = this.active()
    const adv = isGuid(f[p])
    const s = adv ? p + this.advancedCount : p
    const amount = num(f[s])
    if (amount <= 0) return
    const overkill = Math.max(0, num(f[s + 2]))
    const srcFlags = hex(f[3])
    const dstFlags = hex(f[7])
    for (const a of accs) a.touch(ev.time)

    if (adv) this.trackHp(f, p, srcFlags, dstFlags, ev.time)
    this.notePlayers(f, srcFlags, dstFlags, accs)

    // Grupo (inclui pets) batendo em inimigo, ou inimigo batendo no grupo = em combate
    if ((srcFlags & AFFIL_GROUP && isHostileNpc(dstFlags)) || (isHostileNpc(srcFlags) && isGroupPlayer(dstFlags))) {
      this.noteCombat(ev.time)
    }

    // Dano causado pelo grupo (pets e guardiões creditados ao dono)
    if (srcFlags & AFFIL_GROUP && !(dstFlags & AFFIL_GROUP)) {
      const actor = this.resolveSource(f, adv, p, srcFlags)
      if (actor) {
        for (const a of accs) {
          a.p(actor).damage += amount
          if (this.names.has(actor)) a.players.add(actor)
        }
      }
    }

    // Dano recebido pelo grupo de fontes fora do grupo = mecânica (só jogadores com nome conhecido)
    if (isGroupPlayer(dstFlags) && !(srcFlags & AFFIL_GROUP) && this.names.has(f[5])) {
      const isSwing = p === 9
      const key = isSwing ? 'melee' : f[9]
      const ability = isSwing ? MELEE_NAME : f[10] || '?'
      const source = f[2] && f[2] !== 'nil' ? f[2] : 'Ambiente'
      for (const a of accs) {
        a.hit(f[5], key, ability, source, amount)
        a.p(f[5]).damageTaken += amount
      }
      // trackHp acima já atualizou a vida quando o bloco avançado descreve o alvo
      this.pushRecap(f[5], {
        time: ev.time,
        kind: 'hit',
        ability,
        source,
        amount,
        overkill,
        hpPct: this.playerHp.get(f[5]) ?? null
      })
    }
  }

  private onHeal(ev: LogEvent, f: string[], p: number): void {
    const dstFlags = hex(f[7])
    if (!isGroupPlayer(dstFlags)) return
    const adv = isGuid(f[p])
    const s = adv ? p + this.advancedCount : p
    const amount = num(f[s])
    const overheal = num(f[s + (f.length - s >= 5 ? 2 : 1)])
    if (adv) this.trackHp(f, p, hex(f[3]), dstFlags, ev.time)
    if (f[9] === '6262') this.pushDefensive(f[5], ev.time, f[9], f[10])
    // Cura em si mesmo vinda de poção ou pedra de vida
    if (f[1] === f[5]) {
      const kind = consumableKind(f[9], f[10] ?? '')
      if (kind) this.pushConsumable(f[5], ev.time, kind, f[10] || '?')
    }
    const effective = Math.max(0, amount - overheal)
    const healer = this.resolveSource(f, adv, p, hex(f[3]))
    if (healer) {
      for (const a of this.active()) {
        const x = a.p(healer)
        x.healing += effective
        x.overhealing += overheal
        if (this.names.has(healer)) a.players.add(healer)
      }
    }
    if (effective <= 0) return
    this.pushRecap(f[5], {
      time: ev.time,
      kind: 'heal',
      ability: f[10] || '?',
      source: shortName(f[2] || '?'),
      amount: effective,
      overkill: 0,
      hpPct: this.playerHp.get(f[5]) ?? null
    })
  }

  /** Escudo absorvendo dano = cura do conjurador do escudo. */
  private onAbsorb(f: string[]): void {
    // SPELL_ABSORBED, base(9), [spellId, spellName, school do ataque — ausente em melee],
    //   casterGUID, casterName, casterFlags, casterRaidFlags, absorbSpellId, absorbSpellName, absorbSchool, amount, ...
    const c = isGuid(f[9]) ? 9 : 12
    const flags = hex(f[c + 2])
    const amount = num(f[c + 7])
    if (amount <= 0 || !(flags & AFFIL_GROUP)) return
    let healer: string | null = null
    if (flags & TYPE_PLAYER) healer = this.noteName(f[c], f[c + 1]) ? f[c] : null
    else healer = this.owners.get(f[c]) ?? null
    if (!healer) return
    for (const a of this.active()) {
      a.p(healer).healing += amount
      if (this.names.has(healer)) a.players.add(healer)
    }
  }

  /** Parte do dano de um aliado gerada pelos buffs do Evoker Augmentation: vai para o Evoker. */
  private onSupport(f: string[], p: number): void {
    const s = isGuid(f[p]) ? p + this.advancedCount : p
    const amount = num(f[s])
    const supporter = f[f.length - 1]
    if (amount <= 0 || !supporter?.startsWith('Player-')) return
    const beneficiary = this.resolveSource(f, false, p, hex(f[3]))
    if (!beneficiary || beneficiary === supporter) return
    for (const a of this.active()) {
      const from = a.perf.get(beneficiary)
      if (from) from.damage = Math.max(0, from.damage - amount)
      a.p(supporter).damage += amount
      if (this.names.has(supporter)) a.players.add(supporter)
    }
  }

  private onAuraApplied(ev: LogEvent, f: string[]): void {
    const srcFlags = hex(f[3])
    const dstFlags = hex(f[7])
    if (!isGroupPlayer(dstFlags)) return
    if (DEFENSIVE_IDS.has(Number(f[9]))) this.pushDefensive(f[5], ev.time, f[9], f[10])
    if (f[12] === 'DEBUFF' && isHostileNpc(srcFlags)) {
      this.noteName(f[5], f[6])
      for (const a of this.active()) a.debuff(f[9], f[10], f[2], f[5])
      this.openDebuffs.set(`${f[9]}|${f[5]}`, ev.time)
    }
  }

  private onCombatantInfo(ev: LogEvent): void {
    if (!this.pull) return
    const c = parseCombatantInfo(ev.body)
    if (!c) return
    const prev = this.lastTalents.get(c.guid)
    this.lastTalents.set(c.guid, c.talentHash)
    for (const id of c.auraIds) this.combatantAuraIds.add(id)
    this.pull.combatants.set(c.guid, {
      specId: c.specId,
      ilvl: c.ilvl,
      talentsChanged: prev !== undefined && prev !== c.talentHash,
      auraIds: c.auraIds
    })
  }

  /** Ressurreição durante um pull de chefe = b-res. */
  private onResurrect(ev: LogEvent, f: string[]): void {
    if (!this.pull || !isGroupPlayer(hex(f[3]))) return
    this.noteName(f[1], f[2])
    this.noteName(f[5], f[6])
    this.pull.marks.push({
      kind: 'bres',
      offsetMs: Math.max(0, ev.time - this.pull.acc.start),
      name: this.nameOf(f[1]),
      ability: f[10] || '?',
      target: this.nameOf(f[5])
    })
  }

  private onCastStart(f: string[]): void {
    if (!isHostileNpc(hex(f[3]))) return
    for (const a of this.active()) a.cast(f[9], f[10], f[2]).started++
  }

  private onCastSuccess(ev: LogEvent, f: string[]): void {
    const srcFlags = hex(f[3])
    const notable = NOTABLE_SPELLS.get(Number(f[9]))
    if (notable && this.pull && isGroupPlayer(srcFlags) && this.noteName(f[1], f[2])) {
      this.pull.marks.push({
        kind: notable,
        offsetMs: Math.max(0, ev.time - this.pull.acc.start),
        name: this.nameOf(f[1]),
        ability: f[10] || '?'
      })
    }
    if (isGroupPlayer(srcFlags) && DEFENSIVE_IDS.has(Number(f[9]))) {
      this.pushDefensive(f[1], ev.time, f[9], f[10])
    } else if (isHostileNpc(srcFlags)) {
      for (const a of this.active()) a.cast(f[9], f[10], f[2]).completed++
    }
  }

  /** SPELL_DISPEL, base(9), spellId, spellName, school, extraSpellId, extraSpellName, extraSchool, auraType */
  private onDispel(ev: LogEvent, f: string[]): void {
    const srcFlags = hex(f[3])
    if (!(srcFlags & AFFIL_GROUP) || !isGroupPlayer(hex(f[7])) || f[15] !== 'DEBUFF') return
    let who: string | null = null
    if (srcFlags & TYPE_PLAYER) {
      who = f[1]
      this.noteName(f[1], f[2])
    } else if (srcFlags & (TYPE_PET | TYPE_GUARDIAN)) {
      who = this.owners.get(f[1]) ?? null
    }
    if (!who) return
    const key = `${f[12]}|${f[5]}`
    const applied = this.openDebuffs.get(key)
    this.openDebuffs.delete(key)
    this.dispellable.add(f[12])
    for (const a of this.active()) a.dispel(f[12], who, applied !== undefined ? ev.time - applied : null)
    this.version++
  }

  private onInterrupt(f: string[]): void {
    // SPELL_INTERRUPT, base(9), spellId, name, school, extraSpellId, extraSpellName, extraSchool
    const srcFlags = hex(f[3])
    if (!(srcFlags & AFFIL_GROUP) || !isHostileNpc(hex(f[7]))) return
    this.interruptible.add(f[12])
    let who: string | null = null
    if (srcFlags & TYPE_PLAYER) {
      who = f[1]
      this.noteName(f[1], f[2])
    } else if (srcFlags & (TYPE_PET | TYPE_GUARDIAN)) {
      who = this.owners.get(f[1]) ?? null
    }
    for (const a of this.active()) {
      const c = a.cast(f[12], f[13], f[6])
      c.interrupted++
      if (who) c.interrupters.set(who, (c.interrupters.get(who) ?? 0) + 1)
    }
  }

  private onUnitDied(ev: LogEvent, f: string[]): void {
    const flags = hex(f[7])
    if (!isGroupPlayer(flags)) return
    if (f[9] === '1') return // "unconscious on death" = Feign Death, não é morte
    const guid = f[5]
    this.noteName(guid, f[6])

    const recap = (this.recaps.get(guid) ?? []).filter((r) => ev.time - r.time <= RECAP_WINDOW_MS)
    const lastHit = [...recap].reverse().find((r) => r.kind === 'hit')
    const defensives = (this.defensives.get(guid) ?? []).filter((d) => ev.time - d.time <= DEFENSIVE_WINDOW_MS)
    const consumables = (this.consumables.get(guid) ?? []).filter((d) => ev.time - d.time <= DEFENSIVE_WINDOW_MS)
    const death: Omit<PullDeath, 'order' | 'offsetMs'> = {
      guid,
      name: this.nameOf(guid),
      context: this.pull ? this.pull.encounterName : 'Trash',
      ability: lastHit?.ability ?? 'Desconhecido',
      source: lastHit?.source ?? '',
      amount: lastHit?.amount ?? 0,
      overkill: lastHit?.overkill ?? 0,
      recap: recap.map(
        (r): RecapEntry => ({
          offsetMs: r.time - ev.time,
          kind: r.kind,
          ability: r.ability,
          source: r.source,
          amount: r.amount,
          hpPct: r.hpPct
        })
      ),
      defensives: defensives.map((d) => ({ offsetMs: d.time - ev.time, ability: d.ability })),
      consumables: consumables.map((d) => ({ offsetMs: d.time - ev.time, kind: d.kind, ability: d.ability }))
    }
    for (const a of this.active()) a.addDeath(ev.time, death)
    this.recaps.delete(guid)
    this.version++
  }

  // ---------- Helpers ----------

  /** Bloco avançado: [infoGUID, ownerGUID, currentHP, maxHP, ...] — descreve a fonte OU o alvo. */
  private trackHp(f: string[], p: number, srcFlags: number, dstFlags: number, time: number): void {
    const info = f[p]
    const hp = num(f[p + 2])
    const max = num(f[p + 3])
    if (max <= 0) return
    let flags: number
    let name: string
    if (info === f[5]) {
      flags = dstFlags
      name = f[6]
    } else if (info === f[1]) {
      flags = srcFlags
      name = f[2]
    } else return

    if (isGroupPlayer(flags)) this.playerHp.set(info, Math.round((hp / max) * 1000) / 10)
    else if (isHostileNpc(flags) && this.pull) {
      const pull = this.pull
      const before = pull.acc.boss?.guid
      pull.acc.trackBoss(info, name, hp, max)
      const boss = pull.acc.boss
      if (!boss || boss.guid !== info) return
      // Trocou de "chefe" (apareceu unidade com mais vida): as amostras anteriores eram de outra unidade
      if (before !== undefined && before !== info) pull.bossHp = []
      const offset = Math.max(0, time - pull.acc.start)
      const last = pull.bossHp[pull.bossHp.length - 1]
      if (!last || offset - last[0] >= HP_SAMPLE_MS) pull.bossHp.push([offset, Math.round((hp / max) * 1000) / 10])
    }
  }

  /** Quem recebe o crédito: o jogador, ou o dono do pet/guardião. */
  private resolveSource(f: string[], adv: boolean, p: number, flags: number): string | null {
    if (!(flags & AFFIL_GROUP)) return null
    if (flags & TYPE_PLAYER) {
      if (flags & 0x1) this.meGuid = f[1]
      return this.noteName(f[1], f[2]) ? f[1] : null
    }
    if (flags & (TYPE_PET | TYPE_GUARDIAN)) {
      const known = this.owners.get(f[1])
      if (known) return known
      // Bloco avançado: só vale quando descreve a própria fonte do evento
      if (adv && f[p] === f[1]) {
        const owner = f[p + 1]
        if (owner && owner !== NULL_GUID) {
          this.owners.set(f[1], owner)
          return this.owners.get(owner) ?? owner
        }
      }
      if (flags & 0x1 && this.meGuid) return this.meGuid // pet "meu" sem dono conhecido
    }
    return null
  }

  private notePlayers(f: string[], srcFlags: number, dstFlags: number, accs: StatsAcc[]): void {
    // Alguns eventos trazem jogador sem nome ("nil"): não criar um jogador fantasma por isso
    if (isGroupPlayer(srcFlags) && this.noteName(f[1], f[2])) for (const a of accs) a.players.add(f[1])
    if (isGroupPlayer(dstFlags) && this.noteName(f[5], f[6])) for (const a of accs) a.players.add(f[5])
  }

  /** Registra o nome se válido; retorna se o GUID tem nome conhecido. */
  private noteName(guid: string, name: string | undefined): boolean {
    if (name && name !== 'nil') this.names.set(guid, name)
    return this.names.has(guid)
  }

  private pushRecap(guid: string, entry: RawRecap): void {
    const list = this.recaps.get(guid) ?? []
    list.push(entry)
    while (list.length > RECAP_BUFFER || (list.length && entry.time - list[0].time > RECAP_WINDOW_MS)) list.shift()
    this.recaps.set(guid, list)
  }

  private pushDefensive(guid: string, time: number, spellId: string, ability: string): void {
    const list = this.defensives.get(guid) ?? []
    // aura + cast do mesmo defensivo chegam juntos: conta uma vez
    if (list.some((d) => d.spellId === spellId && Math.abs(d.time - time) < 1500)) return
    list.push({ time, spellId, ability: ability || '?' })
    while (list.length && time - list[0].time > DEFENSIVE_WINDOW_MS) list.shift()
    this.defensives.set(guid, list)
  }

  private pushConsumable(guid: string, time: number, kind: 'potion' | 'healthstone', ability: string): void {
    const list = this.consumables.get(guid) ?? []
    // a cura de uma poção pode chegar em mais de um evento: conta uma vez
    if (list.some((d) => d.kind === kind && time - d.time < 1500)) return
    list.push({ time, kind, ability })
    while (list.length && time - list[0].time > DEFENSIVE_WINDOW_MS) list.shift()
    this.consumables.set(guid, list)
  }

  private nameOf = (guid: string): string => shortName(this.names.get(guid) ?? 'Desconhecido')

  private buildPull(pull: PullState, result: PullSummary['result']): PullReport {
    const block = pull.acc.build(this.nameOf, this.interruptible, this.dispellable)
    const boss = pull.acc.boss
    const first = block.deaths[0]
    const top = block.mechanics.find((m) => m.spellId !== 'melee')
    return {
      id: pull.id,
      encounterId: pull.encounterId,
      encounterName: pull.encounterName,
      difficultyId: pull.difficultyId,
      groupSize: pull.groupSize,
      attempt: pull.attempt,
      startedAt: pull.acc.start,
      durationMs: Math.max(0, pull.acc.end - pull.acc.start),
      result,
      bossName: boss?.name ?? null,
      bossHpPct: result === 'kill' ? 0 : boss ? Math.round((boss.hp / boss.maxHp) * 1000) / 10 : null,
      deathCount: block.deaths.length,
      firstDeath: first ? { name: first.name, ability: first.ability, offsetMs: first.offsetMs } : null,
      topMechanic: top ? { ability: top.ability, players: top.players.length } : null,
      missedInterrupts: missed(block.casts),
      ...block,
      combatants: [...pull.combatants].map(
        ([guid, c]): Combatant => ({
          guid,
          name: this.nameOf(guid),
          specId: c.specId,
          ilvl: c.ilvl,
          talentsChanged: c.talentsChanged,
          auras: c.auraIds.map((id) => [id, this.spellNames.get(id) ?? null])
        })
      ),
      timeline: {
        bossHp: endSample(pull.bossHp, pull.acc.end - pull.acc.start, result === 'kill' ? 0 : boss ? (boss.hp / boss.maxHp) * 100 : null),
        marks: [...pull.marks]
      }
    }
  }

  private buildRun(run: RunState, result: RunResult): RunReport {
    const block = run.acc.build(this.nameOf, this.interruptible, this.dispellable)
    let combatMs = run.combatMs
    if (run.segStart !== null && run.lastCombat !== null) combatMs += run.lastCombat - run.segStart
    return {
      id: run.id,
      kind: run.kind,
      instanceId: run.instanceId,
      name: run.name,
      difficultyId: run.difficultyId,
      keyLevel: run.keyLevel,
      startedAt: run.acc.start,
      durationMs: run.officialMs ?? Math.max(0, run.acc.end - run.acc.start),
      result,
      bossesKilled: run.bosses.filter((b) => b.result === 'kill').length,
      bossPulls: run.bosses.length,
      deathCount: block.deaths.length,
      trashPulls: run.trashPulls,
      combatMs,
      outside: result === 'inProgress' && run.leftAt !== null,
      bosses: [...run.bosses],
      ...block
    }
  }

  /** Atualiza a heurística "interrompível" com o que se sabe agora na sessão. */
  private refreshCasts(casts: EnemyCastStat[]): EnemyCastStat[] {
    return casts.map((c) => ({ ...c, interruptible: c.interruptible || this.interruptible.has(c.spellId) }))
  }

  private refreshPull(r: PullReport): PullReport {
    const casts = this.refreshCasts(r.casts)
    // Nomes de auras que o log só mostrou depois (ou que vieram de sessões anteriores)
    const combatants = r.combatants?.map((c) => ({
      ...c,
      auras: c.auras.map(([id, name]): [number, string | null] => [id, name ?? this.spellNames.get(id) ?? null])
    }))
    return { ...r, casts, missedInterrupts: missed(casts), ...(combatants ? { combatants } : {}) }
  }

  /** Nomes das auras de COMBATANT_INFO, para salvar entre sessões. */
  exportSpellNames(): Record<string, string> {
    const out: Record<string, string> = {}
    for (const id of this.combatantAuraIds) {
      const name = this.spellNames.get(id)
      if (name) out[id] = name
    }
    return out
  }

  loadSpellNames(names: Record<string, string>): void {
    for (const [id, name] of Object.entries(names)) if (!this.spellNames.has(Number(id))) this.spellNames.set(Number(id), name)
    for (const r of this.reports) for (const c of r.combatants ?? []) for (const [id] of c.auras) this.combatantAuraIds.add(id)
  }

  private refreshRun(r: RunReport): RunReport {
    return { ...r, casts: this.refreshCasts(r.casts) }
  }
}

/** Insere mantendo a ordem cronológica; o mesmo id (releitura do log) substitui o anterior. */
function upsert<T extends { id: string; startedAt: number }>(list: T[], item: T, max: number): void {
  const i = list.findIndex((x) => x.id === item.id)
  if (i >= 0) list[i] = item
  else {
    list.push(item)
    list.sort((a, b) => a.startedAt - b.startedAt)
  }
  while (list.length > max) list.shift()
}

/** Fecha a curva de vida do chefe no fim do pull (0% no kill). */
function endSample(samples: [number, number][], endMs: number, endPct: number | null): [number, number][] {
  const out = [...samples]
  const last = out[out.length - 1]
  if (endPct === null) return out
  const end: [number, number] = [Math.max(0, endMs), Math.round(endPct * 10) / 10]
  if (last && end[0] <= last[0]) out[out.length - 1] = [last[0], end[1]]
  else out.push(end)
  return out
}

function summaryOfPull(r: PullReport): PullSummary {
  const { deaths: _d, mechanics: _m, debuffs: _b, casts: _c, players: _p, ...summary } = r
  return summary
}

function summaryOfRun(r: RunReport): RunSummary {
  const { deaths: _d, mechanics: _m, debuffs: _b, casts: _c, players: _p, bosses: _x, ...summary } = r
  return summary
}
