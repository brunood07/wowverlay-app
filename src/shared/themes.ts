/** Temas de cor: o padrão do app ou a cor da classe do jogador (cores oficiais das classes). */
export const THEMES = [
  { id: 'default', label: 'WoWverlay', color: '#f58c1f' },
  { id: 'deathknight', label: 'Cavaleiro da Morte', color: '#c41e3a' },
  { id: 'demonhunter', label: 'Caçador de Demônios', color: '#a330c9' },
  { id: 'druid', label: 'Druida', color: '#ff7c0a' },
  { id: 'evoker', label: 'Evocador', color: '#33937f' },
  { id: 'hunter', label: 'Caçador', color: '#aad372' },
  { id: 'mage', label: 'Mago', color: '#3fc7eb' },
  { id: 'monk', label: 'Monge', color: '#00ff98' },
  { id: 'paladin', label: 'Paladino', color: '#f48cba' },
  { id: 'priest', label: 'Sacerdote', color: '#ffffff' },
  { id: 'rogue', label: 'Ladino', color: '#fff468' },
  { id: 'shaman', label: 'Xamã', color: '#0070dd' },
  { id: 'warlock', label: 'Bruxo', color: '#8788ee' },
  { id: 'warrior', label: 'Guerreiro', color: '#c69b6d' }
] as const

export type ThemeId = (typeof THEMES)[number]['id']

export const THEME_IDS = new Set<string>(THEMES.map((t) => t.id))

export function themeColor(id: string): string {
  return THEMES.find((t) => t.id === id)?.color ?? THEMES[0].color
}

/** Texto legível sobre a cor (preto em cores claras, branco nas escuras), pela luminância relativa. */
export function contrastText(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  return L > 0.3 ? '#14110c' : '#ffffff'
}
