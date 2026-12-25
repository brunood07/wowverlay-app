import { ProgressChart, ProgressLegend, PullTip } from './charts'
import { display, formatPct, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import type { PullSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { formatHp, resultLabel } from '../pulls'
import { phaseOf, phaseRange, summarizePhases } from '../../../shared/phases'

export function AttemptsTab({
  pulls,
  selectedId,
  onSelect,
  thresholds = []
}: {
  pulls: PullSummary[]
  selectedId: string
  onSelect: (id: string) => void
  /** Divisas das fases (vida do chefe), vindas da tentativa que foi mais longe */
  thresholds?: number[]
}) {
  const done = pulls.filter((p) => p.result !== 'inProgress')
  const wipes = done.filter((p) => p.result === 'wipe')
  const best = wipes.reduce<PullSummary | null>(
    (b, p) => (p.bossHpPct === null ? b : !b || b.bossHpPct === null || p.bossHpPct < b.bossHpPct ? p : b),
    null
  )
  const kills = done.length - wipes.length
  const avgDuration = done.length ? done.reduce((s, p) => s + p.durationMs, 0) / done.length : 0

  // Primeira morte mais comum entre os wipes: aponta o problema recorrente
  const firstDeathCause = new Map<string, number>()
  for (const p of wipes) if (p.firstDeath) firstDeathCause.set(p.firstDeath.ability, (firstDeathCause.get(p.firstDeath.ability) ?? 0) + 1)
  const recurring = [...firstDeathCause].sort((a, b) => b[1] - a[1])[0]

  // Em que fase os wipes acontecem
  const phases = summarizePhases(
    wipes.filter((p) => p.bossHpPct !== null).map((p) => p.bossHpPct!),
    thresholds
  )
  const phaseLabel = (p: PullSummary) => {
    if (p.result !== 'wipe' || p.bossHpPct === null || !thresholds.length) return null
    const ph = phaseOf(p.bossHpPct, thresholds)
    return ph.inIntermission ? t('phases.intermissionShort', { n: ph.phase }) : t('phases.phaseShort', { n: ph.phase })
  }

  return (
    <>
      <div className="stat-tiles left">
        <div className="tile">
          <span className="tile-label">{t('attempts.attempts')}</span>
          <span className="tile-value">{done.length}</span>
        </div>
        <div className="tile">
          <span className="tile-label">{t('attempts.kills')}</span>
          <span className="tile-value">{kills}</span>
        </div>
        <div className="tile">
          <span className="tile-label">{t('attempts.bestWipe')}</span>
          <span className="tile-value">{best ? formatHp(best.bossHpPct) : '—'}</span>
        </div>
        <div className="tile">
          <span className="tile-label">{t('attempts.avgDuration')}</span>
          <span className="tile-value">{formatDuration(avgDuration)}</span>
        </div>
      </div>
      {done.length > 1 && (
        <section className="chart-card">
          <h3>{t('charts.progress.title')}</h3>
          <p className="muted small chart-sub">{t('charts.progress.sub')}</p>
          <ProgressChart
            items={[...done]
              .sort((a, b) => a.attempt - b.attempt)
              .map((p) => ({
                key: p.id,
                label: `#${p.attempt}`,
                hp: p.result === 'wipe' ? p.bossHpPct : null,
                kill: p.result === 'kill',
                best: best?.id === p.id,
                selected: p.id === selectedId,
                onClick: () => onSelect(p.id),
                tip: <PullTip p={p} />
              }))}
          />
          <ProgressLegend />
        </section>
      )}
      {phases && phases.worst !== null && phases.totalWipes > 1 && (
        <p className="callout">
          <Rich
            text={t('phases.summary', {
              n: phases.wipes[phases.worst - 1]!,
              total: phases.totalWipes,
              phase: phases.worst,
              from: formatPct(phaseRange(phases.worst, thresholds)[0]),
              to: formatPct(phaseRange(phases.worst, thresholds)[1])
            })}
          />{' '}
          <span className="muted small">
            {phases.wipes.map((n, i) => t('phases.count', { phase: i + 1, n })).join(' · ')}
          </span>
        </p>
      )}
      {recurring && recurring[1] > 1 && (
        <p className="callout">
          <Rich text={t('attempts.recurring', { n: recurring[1], total: wipes.length, ability: display(recurring[0]) })} />
        </p>
      )}
      <table className="rtable">
        <thead>
          <tr>
            <th>#</th>
            <th>{t('report.col.result')}</th>
            <th className="num">{t('report.col.bossHp')}</th>
            {thresholds.length > 0 && <th>{t('phases.col')}</th>}
            <th className="num">{t('report.col.duration')}</th>
            <th className="num">{t('report.col.deaths')}</th>
            <th>{t('report.col.firstDeath')}</th>
            <th className="num">{t('report.col.missedKicks')}</th>
          </tr>
        </thead>
        <tbody>
          {pulls.map((p) => {
            const res = resultLabel(p)
            return (
              <tr key={p.id} className={`clickable ${p.id === selectedId ? 'selected' : ''}`} onClick={() => onSelect(p.id)}>
                <td>
                  {p.attempt}
                  {best?.id === p.id && <span className="tag ok">{t('attempts.best')}</span>}
                </td>
                <td>
                  <span className={`badge ${res.cls}`}>{res.text}</span>
                </td>
                <td className="num">{p.result === 'wipe' ? formatHp(p.bossHpPct) : '—'}</td>
                {thresholds.length > 0 && <td>{phaseLabel(p) ?? <span className="muted">—</span>}</td>}
                <td className="num">{formatDuration(p.durationMs)}</td>
                <td className="num">{p.deathCount}</td>
                <td>
                  {p.firstDeath ? (
                    <>
                      {display(p.firstDeath.name)} <span className="muted">· {display(p.firstDeath.ability)} ({formatDuration(p.firstDeath.offsetMs)})</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="num">{p.missedInterrupts}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}
