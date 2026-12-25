/**
 * Magias "notáveis" reconhecidas pelo ID (o nome no log vem no idioma do cliente,
 * então não dá para comparar por nome). Para adicionar uma magia, inclua o ID aqui.
 * Os nomes em inglês são só referência; o overlay exibe o nome que vem do log.
 */

/** Bloodlust e equivalentes (inclui tambores e pets). */
export const LUST_SPELLS: Record<number, string> = {
  2825: 'Bloodlust',
  32182: 'Heroism',
  80353: 'Time Warp',
  264667: 'Primal Rage (pet de caçador)',
  390386: 'Fury of the Aspects',
  90355: 'Ancient Hysteria',
  160452: 'Netherwinds',
  466904: "Harrier's Cry",
  178207: 'Drums of Fury',
  230935: 'Drums of the Mountain',
  256740: 'Drums of the Maelstrom',
  309658: 'Drums of Deathly Ferocity',
  381301: 'Feral Hide Drums',
  444257: 'Thunderous Drums'
}

/** Cooldowns de raide (cura/mitigação em grupo). */
export const RAID_COOLDOWNS: Record<number, string> = {
  98008: 'Spirit Link Totem',
  108280: 'Healing Tide Totem',
  108281: 'Ancestral Guidance',
  740: 'Tranquility',
  64843: 'Divine Hymn',
  62618: 'Power Word: Barrier',
  15286: 'Vampiric Embrace',
  246287: 'Evangelism',
  421453: 'Ultimate Penitence',
  31821: 'Aura Mastery',
  115310: 'Revival',
  388615: 'Restoral',
  97462: 'Rallying Cry',
  51052: 'Anti-Magic Zone',
  196718: 'Darkness',
  363534: 'Rewind',
  374227: 'Zephyr',
  414660: 'Mass Barrier'
}

/**
 * Defensivos pessoais, externos e consumíveis de sobrevivência. Usados na análise de
 * mortes ("usou defensivo antes de morrer?"). Detectados por SPELL_CAST_SUCCESS do
 * jogador ou SPELL_AURA_APPLIED no jogador.
 */
export const DEFENSIVE_SPELLS: Record<number, string> = {
  // Consumíveis
  6262: 'Healthstone',
  // Guerreiro
  871: 'Shield Wall',
  118038: 'Die by the Sword',
  184364: 'Enraged Regeneration',
  23920: 'Spell Reflection',
  97462: 'Rallying Cry',
  // Paladino
  642: 'Divine Shield',
  498: 'Divine Protection',
  31850: 'Ardent Defender',
  86659: 'Guardian of Ancient Kings',
  184662: 'Shield of Vengeance',
  // Caçador
  186265: 'Aspect of the Turtle',
  109304: 'Exhilaration',
  264735: 'Survival of the Fittest',
  // Ladino
  31224: 'Cloak of Shadows',
  5277: 'Evasion',
  1966: 'Feint',
  185311: 'Crimson Vial',
  // Sacerdote
  47585: 'Dispersion',
  19236: 'Desperate Prayer',
  // Cavaleiro da Morte
  48792: 'Icebound Fortitude',
  48707: 'Anti-Magic Shell',
  55233: 'Vampiric Blood',
  49039: 'Lichborne',
  // Xamã
  108271: 'Astral Shift',
  // Mago
  45438: 'Ice Block',
  342245: 'Alter Time',
  55342: 'Mirror Image',
  110959: 'Greater Invisibility',
  // Bruxo
  104773: 'Unending Resolve',
  108416: 'Dark Pact',
  // Monge
  115203: 'Fortifying Brew',
  122783: 'Diffuse Magic',
  122470: 'Touch of Karma',
  122278: 'Dampen Harm',
  // Druida
  22812: 'Barkskin',
  61336: 'Survival Instincts',
  22842: 'Frenzied Regeneration',
  // Caçador de Demônios
  198589: 'Blur',
  196555: 'Netherwalk',
  // Evocador
  363916: 'Obsidian Scales',
  374348: 'Renewing Blaze',
  // Externos (aplicados por outro jogador)
  33206: 'Pain Suppression',
  47788: 'Guardian Spirit',
  102342: 'Ironbark',
  116849: 'Life Cocoon',
  6940: 'Blessing of Sacrifice',
  1022: 'Blessing of Protection',
  357170: 'Time Dilation'
}

export const DEFENSIVE_IDS = new Set(Object.keys(DEFENSIVE_SPELLS).map(Number))

export type NotableKind = 'lust' | 'raidcd'

export const NOTABLE_SPELLS = new Map<number, NotableKind>([
  ...Object.keys(LUST_SPELLS).map((id) => [Number(id), 'lust'] as const),
  ...Object.keys(RAID_COOLDOWNS).map((id) => [Number(id), 'raidcd'] as const)
])

/**
 * Consumíveis de cura (poção e pedra de vida), reconhecidos pela cura que o jogador dá em si mesmo.
 * As poções mudam de ID a cada expansão, então vale o nome, nos idiomas do cliente do jogo.
 */
const HEALTHSTONE_IDS = new Set([6262])
const HEALTHSTONE_NAME = /healthstone|pedra de vida|piedra de salud|pierre de soins|gesundheitsstein|pietra della salute|камень здоровья|治疗石|治療石|생명석/i
const POTION_NAME = /healing potion|poção de cura|poción de sanación|poción curativa|potion de soins|heiltrank|pozione di cura|лечебное зелье|治疗药水|治療藥水|치유 물약/i

export function consumableKind(spellId: string, name: string): 'healthstone' | 'potion' | null {
  if (HEALTHSTONE_IDS.has(Number(spellId)) || HEALTHSTONE_NAME.test(name)) return 'healthstone'
  if (POTION_NAME.test(name)) return 'potion'
  return null
}
