// "Ocultar nomes" ao compartilhar: troca o nome de cada jogador do grupo por função + número
// ("Tanque 1", "Cura 2", "DPS 3"), ou "Jogador N" sem a especialização. Inimigos não mudam.
import { ROLE_ORDER, SPECS, type Role } from '../specs'

const ROLE_ALIAS: Record<Role, string> = { tank: 'Tanque', healer: 'Cura', dps: 'DPS' }
/** Campos que guardam nome de jogador nos relatórios (nome do chefe e da instância só mudam se coincidirem). */
const NAME_KEYS = new Set(['name', 'target', 'source'])

export function aliasMap(players: { guid: string; name: string }[], specOf: (guid: string) => number | undefined = () => undefined) {
  const withRole = players.map((p) => ({ ...p, role: SPECS[specOf(p.guid) ?? -1]?.role ?? null }))
  const known = withRole.some((p) => p.role)
  const sorted = [...withRole].sort(
    (a, b) => (a.role ? ROLE_ORDER[a.role] : 3) - (b.role ? ROLE_ORDER[b.role] : 3) || a.name.localeCompare(b.name)
  )
  const counters: Record<string, number> = {}
  const map = new Map<string, string>()
  for (const p of sorted) {
    const label = known && p.role ? ROLE_ALIAS[p.role] : 'Jogador'
    counters[label] = (counters[label] ?? 0) + 1
    if (!map.has(p.name)) map.set(p.name, `${label} ${counters[label]}`)
  }
  return map
}

/** Cópia do relatório com os nomes dos jogadores trocados. */
export function anonymize<T>(report: T, aliases: Map<string, string>): T {
  const walk = (v: unknown, key?: string): unknown => {
    if (typeof v === 'string') return key && NAME_KEYS.has(key) ? (aliases.get(v) ?? v) : v
    if (Array.isArray(v)) return v.map((x) => walk(x))
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {}
      for (const [k, x] of Object.entries(v)) out[k] = walk(x, k)
      return out
    }
    return v
  }
  return walk(report) as T
}
