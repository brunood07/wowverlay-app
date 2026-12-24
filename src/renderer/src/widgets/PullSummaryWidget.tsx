import { display, t, tn } from '../../../shared/i18n'
import { useEffect, useMemo, useState } from 'react'
import type { PullReport, PullSummary } from '../../../shared/types'
import { buildVerdict } from '../../../shared/verdict'
import { formatDuration } from '../format'
import { difficultyName, formatHp, resultLabel } from '../pulls'

const MAX_POINTS = 3

/** Resumo do último pull de chefe no overlay: resultado e o "por que wipou?" em poucas linhas. */
export function PullSummaryWidget({ pulls }: { pulls: PullSummary[] }) {
  const p = pulls[0]
  const [report, setReport] = useState<PullReport | null>(null)

  // O veredito precisa do relatório completo; recarrega quando o pull mais recente muda ou termina
  useEffect(() => {
    if (!p || p.result === 'inProgress') return setReport(null)
    let alive = true
    void window.api.getPull(p.id).then((r) => alive && setReport(r))
    return () => {
      alive = false
    }
  }, [p?.id, p?.result])

  const same = useMemo(
    () => (p ? pulls.filter((x) => x.encounterId === p.encounterId && x.difficultyId === p.difficultyId) : []),
    [pulls, p?.encounterId, p?.difficultyId]
  )
  const points = useMemo(
    () => (report && report.id === p?.id ? buildVerdict(report, same).points.slice(0, MAX_POINTS) : []),
    [report, same, p?.id]
  )

  if (!p) {
    return (
      <div className="panel pull-summary">
        <div className="panel-header">
          <span className="panel-title">{t('widgets.pullSummary.label')}</span>
        </div>
        <div className="panel-empty">{t('overlay.waitingPull')}</div>
      </div>
    )
  }

  const res = resultLabel(p)
  // Melhor das OUTRAS tentativas que wiparam (o kill é 0% e não serve de comparação)
  const otherWipes = same.filter((x) => x.id !== p.id && x.result === 'wipe' && x.bossHpPct !== null)
  const best = otherWipes.length ? Math.min(...otherWipes.map((x) => x.bossHpPct!)) : null

  return (
    <div className={`panel pull-summary ${p.result}`}>
      <div className="panel-header">
        <span className="panel-title" title={p.encounterName}>
          {display(p.encounterName)}
        </span>
        <span className="panel-seg">
          #{p.attempt} · {difficultyName(p.difficultyId)}
        </span>
        <span className={`badge ${res.cls}`}>{res.text}</span>
        <span className="panel-time">{formatDuration(p.durationMs)}</span>
      </div>
      {p.result === 'inProgress' ? (
        <div className="panel-empty">{t('overlay.pullInProgress')}</div>
      ) : (
        <>
          <div className="ps-hero">
            {p.result === 'wipe' ? (
              <>
                <span className="ps-hp">{formatHp(p.bossHpPct)}</span>
                <span className="muted">
                  {best === null
                    ? t('overlay.bossHpLeft')
                    : p.bossHpPct !== null && p.bossHpPct <= best
                      ? t('overlay.bestSoFar')
                      : t('overlay.best', { hp: formatHp(best) })}
                </span>
              </>
            ) : (
              <span className="ps-kill">{t('overlay.bossDefeated')}</span>
            )}
          </div>
          {points.length > 0 && (
            <ul className="ps-points">
              {points.map((x, i) => (
                <li key={i} className={x.tone}>
                  {x.text}
                </li>
              ))}
            </ul>
          )}
          <div className="panel-footer ps-footer">
            <span>
              {tn('discord.deathsCount', p.deathCount)}
            </span>
            <span className={p.missedInterrupts > 0 ? 'ps-bad' : ''}>
              {tn('overlay.missedKicks', p.missedInterrupts)}
            </span>
          </div>
        </>
      )}
    </div>
  )
}
