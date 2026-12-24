import { t, type Key } from './i18n'

const theme = <I extends string>(id: I, color: string) => ({
  id,
  color,
  get label() {
    return id === 'default' ? 'WoWverlay' : t(`classes.${id}` as Key)
  }
})

/** Temas de cor: o padrão do app ou a cor da classe do jogador (cores oficiais das classes). */
export const THEMES = [
  theme('default', '#f58c1f'),
  theme('deathknight', '#c41e3a'),
  theme('demonhunter', '#a330c9'),
  theme('druid', '#ff7c0a'),
  theme('evoker', '#33937f'),
  theme('hunter', '#aad372'),
  theme('mage', '#3fc7eb'),
  theme('monk', '#00ff98'),
  theme('paladin', '#f48cba'),
  theme('priest', '#ffffff'),
  theme('rogue', '#fff468'),
  theme('shaman', '#0070dd'),
  theme('warlock', '#8788ee'),
  theme('warrior', '#c69b6d')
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
