// COMBATANT_INFO: sai logo depois do ENCOUNTER_START (e do CHALLENGE_MODE_START), um por jogador.
//   COMBATANT_INFO,guid,faction,<atributos…>,specId,[talentos],(pvp),[itens],[auras],honra,temporada,rating,tier
// Itens: (itemId,ilvl,(encantamentos),(bônus),(gemas)), um por slot a partir da cabeça.
// Auras: lista plana de trios casterGUID,spellId,cargas.

export interface ParsedCombatant {
  guid: string
  specId: number
  ilvl: number | null
  talentHash: string
  auraIds: number[]
}

/** Divide por vírgulas fora de [] e (). */
export function splitTop(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '[' || c === '(') depth++
    else if (c === ']' || c === ')') depth--
    else if (c === ',' && depth === 0) {
      out.push(s.slice(start, i))
      start = i + 1
    }
  }
  out.push(s.slice(start))
  return out
}

const inner = (s: string | undefined) => (s ?? '').trim().slice(1, -1)

/** Slots que não contam no item level: camisa (4) e tabardo (19). Índices a partir de 0. */
const SHIRT = 3
const MAIN_HAND = 15
const OFF_HAND = 16

function averageIlvl(itemsField: string): number | null {
  const items = splitTop(inner(itemsField)).map((it) => splitTop(inner(it)))
  let sum = 0
  let slots = 0
  for (let i = 0; i <= OFF_HAND && i < items.length; i++) {
    if (i === SHIRT) continue
    const id = Number(items[i]?.[0])
    const ilvl = Number(items[i]?.[1])
    if (i === OFF_HAND) {
      // Sem mão secundária: arma de duas mãos conta duas vezes
      if (id > 0 && ilvl > 0) sum += ilvl
      else sum += Number(items[MAIN_HAND]?.[1]) || 0
      slots++
      continue
    }
    if (id > 0 && ilvl > 0) sum += ilvl
    slots++
  }
  const equipped = items.filter((it, i) => i <= OFF_HAND && i !== SHIRT && Number(it[0]) > 0).length
  // Personagem quase sem equipamento no log (ou formato inesperado): não arrisca um número
  return slots === 16 && equipped >= 8 ? Math.round((sum / 16) * 10) / 10 : null
}

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export function parseCombatantInfo(body: string): ParsedCombatant | null {
  const f = splitTop(body)
  const guid = f[1]
  const t = f.findIndex((x) => x.startsWith('['))
  if (!guid?.startsWith('Player-') || t < 3) return null
  const auras = splitTop(inner(f[t + 3]))
  const auraIds: number[] = []
  for (let i = 1; i < auras.length; i += 3) {
    const id = Number(auras[i])
    if (id > 0 && !auraIds.includes(id)) auraIds.push(id)
  }
  return {
    guid,
    specId: Number(f[t - 1]) || 0,
    ilvl: f[t + 2] ? averageIlvl(f[t + 2]) : null,
    talentHash: hash(f[t] ?? ''),
    auraIds
  }
}
