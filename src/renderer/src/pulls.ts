import { difficultyName } from '../../shared/difficulty'
import type { PullSummary } from '../../shared/types'

export { difficultyName }

export function resultLabel(p: Pick<PullSummary, 'result'>): { text: string; cls: string } {
  if (p.result === 'kill') return { text: 'Kill', cls: 'kill' }
  if (p.result === 'wipe') return { text: 'Wipe', cls: 'wipe' }
  return { text: 'Em andamento', cls: 'live' }
}

export function formatHp(pct: number | null): string {
  return pct === null ? '—' : `${pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}
