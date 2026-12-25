// Tradução da interface: português (Brasil), inglês e espanhol.
// O dicionário pt-BR é a referência: en/es são tipados a partir dele (faltou uma chave = erro de compilação).
// Nomes que vêm do jogo (habilidades, chefes, jogadores) aparecem como o log grava, no idioma do cliente do WoW.
import { en } from './en'
import { es } from './es'
import { pt, type Dict } from './pt'

export type Locale = 'pt-BR' | 'en' | 'es'

export const LOCALES: { id: Locale; label: string; intl: string }[] = [
  { id: 'pt-BR', label: 'Português (Brasil)', intl: 'pt-BR' },
  { id: 'en', label: 'English', intl: 'en-US' },
  { id: 'es', label: 'Español', intl: 'es-ES' }
]
const DICTS: Record<Locale, Dict> = { 'pt-BR': pt, en, es }

let current: Locale = 'pt-BR'

export function isLocale(x: unknown): x is Locale {
  return x === 'pt-BR' || x === 'en' || x === 'es'
}

export function setLocale(l: Locale | null | undefined): void {
  current = isLocale(l) ? l : 'pt-BR'
}

export function getLocale(): Locale {
  return current
}

/** Tag para Intl (números e datas). */
export function intlTag(): string {
  return LOCALES.find((l) => l.id === current)!.intl
}

/** Idioma do sistema operacional → idioma do app (pt-BR para português, es para espanhol, senão inglês). */
export function localeFromSystem(tag: string): Locale {
  const t = tag.toLowerCase()
  if (t.startsWith('pt')) return 'pt-BR'
  if (t.startsWith('es')) return 'es'
  return 'en'
}

// ---------- Chaves tipadas ----------

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>
}[keyof T & string]

export type Key = Leaves<Dict>
type PluralBase<K> = K extends `${infer B}.one` ? B : never
export type PluralKey = PluralBase<Key>

export type Params = Record<string, string | number>

function lookup(dict: Dict, key: string): string | undefined {
  let v: unknown = dict
  for (const part of key.split('.')) {
    if (v && typeof v === 'object') v = (v as Record<string, unknown>)[part]
    else return undefined
  }
  return typeof v === 'string' ? v : undefined
}

function fill(s: string, params?: Params): string {
  if (!params) return s
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m))
}

/** Texto traduzido; {nome} é trocado pelos parâmetros. Sem a chave no idioma, cai no pt-BR. */
export function t(key: Key, params?: Params): string {
  return fill(lookup(DICTS[current], key) ?? lookup(pt, key) ?? key, params)
}

/** Texto dinâmico (chave montada em tempo de execução, ex.: `spec.${id}`); devolve null se não existir. */
export function tMaybe(key: string, params?: Params): string | null {
  const s = lookup(DICTS[current], key) ?? lookup(pt, key)
  return s === undefined ? null : fill(s, params)
}

/** Plural: usa `<chave>.one` para 1 e `<chave>.other` para o resto; {n} vira o número formatado. */
export function tn(key: PluralKey, n: number, params?: Params): string {
  const k = (n === 1 ? `${key}.one` : `${key}.other`) as Key
  return t(k, { n: formatInt(n), ...params })
}

// ---------- Números ----------

export function formatInt(n: number): string {
  return n.toLocaleString(intlTag(), { maximumFractionDigits: 0 })
}

/** Hora curta (21:14 / 9:14 PM) */
export function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString(intlTag(), { hour: '2-digit', minute: '2-digit' })
}

/** Valor em centavos na moeda indicada (R$ 9,90 / R$9.90) */
export function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString(intlTag(), { style: 'currency', currency: currency.toUpperCase() })
}

/** Data curta (24/12/2026) */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(intlTag())
}

/** Porcentagem com até 1 casa: 34,2% / 34.2% */
export function formatPct(x: number): string {
  return `${x.toLocaleString(intlTag(), { maximumFractionDigits: 1 })}%`
}

// ---------- Valores internos gravados nos relatórios ----------

/**
 * O analisador grava alguns marcadores em português (pulls salvos dependem deles). Na hora de exibir,
 * eles viram o texto do idioma atual; qualquer outro nome (do jogo) passa direto.
 */
const STORED: Record<string, Key> = {
  'Corpo a corpo': 'stored.melee',
  Desconhecido: 'stored.unknown',
  Ambiente: 'stored.environment',
  Trash: 'stored.trash',
  Encontro: 'stored.encounter',
  Combate: 'stored.combat',
  Raide: 'stored.raid',
  Queda: 'stored.falling',
  Afogamento: 'stored.drowning',
  Fadiga: 'stored.fatigue',
  Fogo: 'stored.fire',
  Lava: 'stored.lava',
  Lodo: 'stored.slime'
}

export function display(name: string): string {
  const k = STORED[name]
  return k ? t(k) : name
}
