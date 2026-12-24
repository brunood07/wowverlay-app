// Preparação no pull (COMBATANT_INFO): consumíveis e buffs de raide de cada jogador.
// O COMBATANT_INFO só traz o ID das auras; o nome vem de outros eventos do log (SPELL_AURA_APPLIED),
// no idioma do cliente. Consumíveis são reconhecidos pelo nome (inglês e português) ou por IDs conhecidos;
// buffs de raide, pelo ID.
import { t } from './i18n'
import { SPECS } from './specs'
import type { Combatant } from './types'

export type PrepCheck = { ok: true; name: string } | { ok: false }

export interface RaidBuff {
  key: string
  readonly label: string
  /** Classe que aplica (o buff só é cobrado se ela estiver no grupo) */
  classId: string
  ids: number[]
  /** Variações por classe que não estão na lista de IDs */
  name?: RegExp
}

export const RAID_BUFFS: RaidBuff[] = [
  { key: 'int', get label() { return t('buffs.int') }, classId: 'mage', ids: [1459] },
  { key: 'stam', get label() { return t('buffs.stam') }, classId: 'priest', ids: [21562] },
  { key: 'ap', get label() { return t('buffs.ap') }, classId: 'warrior', ids: [6673] },
  { key: 'vers', get label() { return t('buffs.vers') }, classId: 'druid', ids: [1126] },
  { key: 'skyfury', get label() { return t('buffs.skyfury') }, classId: 'shaman', ids: [462854] },
  { key: 'bronze', get label() { return t('buffs.bronze') }, classId: 'evoker', ids: [381748], name: /Blessing of the Bronze|B[êe]n[çc][ãa]o do Bronze/i }
]

const FLASK = { ids: [431974], name: /^(Flask|Phial|Frasco|Fiala)\b/i }
const FOOD = { ids: [1305154, 1219182], name: /Well Fed|Bem[- ]alimentad|Alimentad[oa]/i }
const RUNE = { ids: [] as number[], name: /Augment(ation)? Rune|Draconic Augmentation|Runa de (Aprimoramento|Aumento)/i }

function find(auras: Combatant['auras'], rule: { ids: number[]; name: RegExp }): PrepCheck {
  const a = auras.find(([id, name]) => rule.ids.includes(id) || (name !== null && rule.name.test(name)))
  return a ? { ok: true, name: a[1] ?? `Magia ${a[0]}` } : { ok: false }
}

export interface PlayerPrep {
  flask: PrepCheck
  food: PrepCheck
  rune: PrepCheck
  /** Buffs de raide ativos (chaves de RAID_BUFFS) */
  buffs: Set<string>
}

export function playerPrep(c: Combatant): PlayerPrep {
  const buffs = new Set<string>()
  for (const b of RAID_BUFFS) {
    if (c.auras.some(([id, name]) => b.ids.includes(id) || (b.name && name !== null && b.name.test(name)))) buffs.add(b.key)
  }
  return { flask: find(c.auras, FLASK), food: find(c.auras, FOOD), rune: find(c.auras, RUNE), buffs }
}

export interface PrepSummary {
  players: { c: Combatant; prep: PlayerPrep }[]
  noFlask: Combatant[]
  noFood: Combatant[]
  noRune: Combatant[]
  talentChanges: Combatant[]
  /** Buffs cuja classe está no grupo, com quem estava sem */
  buffs: { buff: RaidBuff; available: boolean; missing: Combatant[] }[]
  avgIlvl: number | null
}

export function summarizePrep(combatants: Combatant[]): PrepSummary {
  const players = [...combatants].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ c, prep: playerPrep(c) }))
  const classes = new Set(combatants.map((c) => SPECS[c.specId]?.classId).filter(Boolean))
  const ilvls = combatants.map((c) => c.ilvl).filter((x): x is number => x !== null)
  return {
    players,
    noFlask: players.filter((p) => !p.prep.flask.ok).map((p) => p.c),
    noFood: players.filter((p) => !p.prep.food.ok).map((p) => p.c),
    noRune: players.filter((p) => !p.prep.rune.ok).map((p) => p.c),
    talentChanges: combatants.filter((c) => c.talentsChanged),
    buffs: RAID_BUFFS.map((buff) => ({
      buff,
      available: classes.has(buff.classId),
      missing: classes.has(buff.classId) ? players.filter((p) => !p.prep.buffs.has(buff.key)).map((p) => p.c) : []
    })),
    avgIlvl: ilvls.length ? Math.round((ilvls.reduce((s, x) => s + x, 0) / ilvls.length) * 10) / 10 : null
  }
}
