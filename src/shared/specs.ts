import { t, type Key } from './i18n'

// Especializações pelo ID que vem no COMBATANT_INFO. A classe usa os mesmos ids dos temas (themes.ts),
// para colorir os nomes com a cor da classe.

export type Role = 'tank' | 'healer' | 'dps'

export interface SpecInfo {
  /** Traduzido na hora do acesso */
  readonly name: string
  classId: string
  role: Role
}

const s = (id: number, classId: string, role: Role = 'dps'): SpecInfo => ({
  get name() {
    return t(`specs.${id}` as Key)
  },
  classId,
  role
})

export const SPECS: Record<number, SpecInfo> = {
  // Guerreiro
  71: s(71, 'warrior'),
  72: s(72, 'warrior'),
  73: s(73, 'warrior', 'tank'),
  // Paladino
  65: s(65, 'paladin', 'healer'),
  66: s(66, 'paladin', 'tank'),
  70: s(70, 'paladin'),
  // Caçador
  253: s(253, 'hunter'),
  254: s(254, 'hunter'),
  255: s(255, 'hunter'),
  // Ladino
  259: s(259, 'rogue'),
  260: s(260, 'rogue'),
  261: s(261, 'rogue'),
  // Sacerdote
  256: s(256, 'priest', 'healer'),
  257: s(257, 'priest', 'healer'),
  258: s(258, 'priest'),
  // Cavaleiro da Morte
  250: s(250, 'deathknight', 'tank'),
  251: s(251, 'deathknight'),
  252: s(252, 'deathknight'),
  // Xamã
  262: s(262, 'shaman'),
  263: s(263, 'shaman'),
  264: s(264, 'shaman', 'healer'),
  // Mago
  62: s(62, 'mage'),
  63: s(63, 'mage'),
  64: s(64, 'mage'),
  // Bruxo
  265: s(265, 'warlock'),
  266: s(266, 'warlock'),
  267: s(267, 'warlock'),
  // Monge
  268: s(268, 'monk', 'tank'),
  269: s(269, 'monk'),
  270: s(270, 'monk', 'healer'),
  // Druida
  102: s(102, 'druid'),
  103: s(103, 'druid'),
  104: s(104, 'druid', 'tank'),
  105: s(105, 'druid', 'healer'),
  // Caçador de Demônios
  577: s(577, 'demonhunter'),
  581: s(581, 'demonhunter', 'tank'),
  1480: s(1480, 'demonhunter'),
  // Evocador
  1467: s(1467, 'evoker'),
  1468: s(1468, 'evoker', 'healer'),
  1473: s(1473, 'evoker')
}

export const ROLE_ORDER: Record<Role, number> = { tank: 0, healer: 1, dps: 2 }
