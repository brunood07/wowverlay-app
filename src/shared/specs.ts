// Especializações pelo ID que vem no COMBATANT_INFO. A classe usa os mesmos ids dos temas (themes.ts),
// para colorir os nomes com a cor da classe.

export type Role = 'tank' | 'healer' | 'dps'

export interface SpecInfo {
  name: string
  classId: string
  role: Role
}

const s = (name: string, classId: string, role: Role = 'dps'): SpecInfo => ({ name, classId, role })

export const SPECS: Record<number, SpecInfo> = {
  // Guerreiro
  71: s('Armas', 'warrior'),
  72: s('Fúria', 'warrior'),
  73: s('Proteção', 'warrior', 'tank'),
  // Paladino
  65: s('Sagrado', 'paladin', 'healer'),
  66: s('Proteção', 'paladin', 'tank'),
  70: s('Retribuição', 'paladin'),
  // Caçador
  253: s('Domínio das Feras', 'hunter'),
  254: s('Precisão', 'hunter'),
  255: s('Sobrevivência', 'hunter'),
  // Ladino
  259: s('Assassinato', 'rogue'),
  260: s('Fora da Lei', 'rogue'),
  261: s('Subterfúgio', 'rogue'),
  // Sacerdote
  256: s('Disciplina', 'priest', 'healer'),
  257: s('Sagrado', 'priest', 'healer'),
  258: s('Sombra', 'priest'),
  // Cavaleiro da Morte
  250: s('Sangue', 'deathknight', 'tank'),
  251: s('Gélido', 'deathknight'),
  252: s('Profano', 'deathknight'),
  // Xamã
  262: s('Elemental', 'shaman'),
  263: s('Aperfeiçoamento', 'shaman'),
  264: s('Restauração', 'shaman', 'healer'),
  // Mago
  62: s('Arcano', 'mage'),
  63: s('Fogo', 'mage'),
  64: s('Gélido', 'mage'),
  // Bruxo
  265: s('Suplício', 'warlock'),
  266: s('Demonologia', 'warlock'),
  267: s('Destruição', 'warlock'),
  // Monge
  268: s('Mestre Cervejeiro', 'monk', 'tank'),
  269: s('Andarilho do Vento', 'monk'),
  270: s('Tecelão da Névoa', 'monk', 'healer'),
  // Druida
  102: s('Equilíbrio', 'druid'),
  103: s('Feral', 'druid'),
  104: s('Guardião', 'druid', 'tank'),
  105: s('Restauração', 'druid', 'healer'),
  // Caçador de Demônios
  577: s('Devastação', 'demonhunter'),
  581: s('Vingança', 'demonhunter', 'tank'),
  1480: s('Devorador', 'demonhunter'),
  // Evocador
  1467: s('Devastação', 'evoker'),
  1468: s('Preservação', 'evoker', 'healer'),
  1473: s('Aumento', 'evoker')
}

export const ROLE_ORDER: Record<Role, number> = { tank: 0, healer: 1, dps: 2 }
