import { difficultyName } from '../../shared/difficulty'
import { formatPct, t } from '../../shared/i18n'
import type { PullSummary } from '../../shared/types'

export { difficultyName }

export function resultLabel(p: Pick<PullSummary, 'result'>): { text: string; cls: string } {
  if (p.result === 'kill') return { text: t('result.kill'), cls: 'kill' }
  if (p.result === 'wipe') return { text: t('result.wipe'), cls: 'wipe' }
  return { text: t('result.inProgress'), cls: 'live' }
}

export function formatHp(pct: number | null): string {
  return pct === null ? '—' : formatPct(pct)
}
