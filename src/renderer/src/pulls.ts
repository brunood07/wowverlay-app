import type { PullSummary } from '../../shared/types'

const DIFFICULTY: Record<number, string> = {
  1: 'Normal',
  2: 'Heroico',
  8: 'Mítica+',
  14: 'Normal',
  15: 'Heroico',
  16: 'Mítico',
  17: 'LFR',
  23: 'Mítico',
  24: 'Timewalking',
  33: 'Timewalking'
}

export function difficultyName(id: number): string {
  return DIFFICULTY[id] ?? `Dificuldade ${id}`
}

export function resultLabel(p: Pick<PullSummary, 'result'>): { text: string; cls: string } {
  if (p.result === 'kill') return { text: 'Kill', cls: 'kill' }
  if (p.result === 'wipe') return { text: 'Wipe', cls: 'wipe' }
  return { text: 'Em andamento', cls: 'live' }
}

export function formatHp(pct: number | null): string {
  return pct === null ? '—' : `${pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}
