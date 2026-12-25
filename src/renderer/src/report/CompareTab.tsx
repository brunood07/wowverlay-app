import { useEffect, useMemo, useState } from 'react'
import { display, t } from '../../../shared/i18n'
import { comparePulls, defaultOther, type CompareRow } from '../../../shared/compare'
import type { PullReport, PullSummary } from '../../../shared/types'
import { clock } from '../../../shared/verdict'
import { formatDuration, formatNumber } from '../format'
import { formatHp, resultLabel } from '../pulls'
import { Rich } from '../Rich'
import { Timeline } from './VerdictCard'

/** Comparar a tentativa selecionada com outra do mesmo chefe. */
export function CompareTab({ report, attempts }: { report: PullReport; attempts: PullSummary[] }) {
  const others = useMemo(() => attempts.filter((p) => p.id !== report.id && p.result !== 'inProgress'), [attempts, report.id])
  const [otherId, setOtherId] = useState<string | null>(null)
  const [other, setOther] = useState<PullReport | null>(null)

  // Ao trocar de pull, volta para a tentativa padrão (o kill ou o melhor wipe)
  useEffect(() => setOtherId(defaultOther(report, attempts)?.id ?? null), [report.id])
  useEffect(() => {
    if (!otherId) return setOther(null)
    let alive = true
    void window.api.getPull(otherId).then((r) => alive && setOther(r))
    return () => {
      alive = false
    }
  }, [otherId])

  if (others.length === 0) return <p className="muted">{t('compare.none')}</p>
  return <CompareView report={report} others={others} other={other} otherId={otherId} onPick={setOtherId} />
}

/** Desenho da comparação (separado do carregamento para poder ser testado/visualizado com dados fixos). */
export function CompareView({
  report,
  others,
  other,
  otherId,
  onPick
}: {
  report: PullReport
  others: PullSummary[]
  other: PullReport | null
  otherId: string | null
  onPick: (id: string) => void
}) {
  const cmp = useMemo(() => (other ? comparePulls(report, other) : null), [report, other])

  const nameA = `#${report.attempt}`
  const nameB = other ? `#${other.attempt}` : '…'
  const optionLabel = (p: PullSummary) => {
    const res = resultLabel(p)
    return `#${p.attempt} · ${res.text}${p.result === 'wipe' && p.bossHpPct !== null ? ` ${formatHp(p.bossHpPct)}` : ''}`
  }

  return (
    <>
      <div className="compare-pick">
        <span>{t('compare.with', { a: report.attempt })}</span>
        <label className="select">
          <select value={otherId ?? ''} onChange={(e) => onPick(e.target.value)} aria-label={t('compare.with', { a: report.attempt })}>
            {others.map((p) => (
              <option key={p.id} value={p.id}>
                {optionLabel(p)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!other || !cmp ? (
        <p className="muted">{t('common.loading')}</p>
      ) : (
        <>
          <p className="callout">
            <Rich
              text={
                cmp.divergence
                  ? t(cmp.divergence.ahead === 'a' ? 'compare.divergedAhead' : 'compare.divergedBehind', {
                      at: clock(cmp.divergence.atMs),
                      a: nameA,
                      b: nameB,
                      gap: Math.round(cmp.divergence.gapPct)
                    })
                  : report.timeline?.bossHp.length && other.timeline?.bossHp.length
                    ? t('compare.together')
                    : t('compare.noCurve')
              }
            />
          </p>

          {report.timeline && report.timeline.bossHp.length > 1 && (
            <section className="chart-card">
              <Timeline report={report} best={other} otherLabel={t('compare.dashed', { b: nameB })} otherShort={nameB} />
            </section>
          )}

          <table className="rtable compare-table">
            <thead>
              <tr>
                <th>{t('compare.metric')}</th>
                <th className="num">{nameA}</th>
                <th className="num">{nameB}</th>
              </tr>
            </thead>
            <tbody>
              {cmp.rows
                .filter((r) => r.a !== null || r.b !== null)
                .map((r) => (
                  <tr key={r.key}>
                    <td>{t(`compare.rows.${r.key}`)}</td>
                    <td className={`num ${r.better === 'a' ? 'better' : r.better === 'b' ? 'worse' : ''}`}>{value(r, r.a, report)}</td>
                    <td className={`num ${r.better === 'b' ? 'better' : r.better === 'a' ? 'worse' : ''}`}>{value(r, r.b, other)}</td>
                  </tr>
                ))}
            </tbody>
          </table>

          {cmp.mechanics.length > 0 && (
            <section className="compare-block">
              <h3>{t('compare.mechanicsTitle')}</h3>
              <table className="rtable">
                <thead>
                  <tr>
                    <th>{t('compare.mechanic')}</th>
                    <th className="num">{nameA}</th>
                    <th className="num">{nameB}</th>
                  </tr>
                </thead>
                <tbody>
                  {cmp.mechanics.map((m) => (
                    <tr key={m.key}>
                      <td>{display(m.label)}</td>
                      <td className={`num ${m.a < m.b ? 'better' : 'worse'}`}>{m.a}</td>
                      <td className={`num ${m.b < m.a ? 'better' : 'worse'}`}>{m.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {cmp.players.length > 0 && (
            <section className="compare-block">
              <h3>{t('compare.playersTitle')}</h3>
              <table className="rtable">
                <thead>
                  <tr>
                    <th>{t('compare.player')}</th>
                    <th className="num">
                      {nameA} · {t('compare.deathsShort')}
                    </th>
                    <th className="num">
                      {nameB} · {t('compare.deathsShort')}
                    </th>
                    <th className="num">
                      {nameA} · {t('compare.hitsShort')}
                    </th>
                    <th className="num">
                      {nameB} · {t('compare.hitsShort')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cmp.players.map((p) => (
                    <tr key={p.guid}>
                      <td>{display(p.name)}</td>
                      <td className={`num ${p.deathsA < p.deathsB ? 'better' : p.deathsA > p.deathsB ? 'worse' : ''}`}>{p.deathsA}</td>
                      <td className={`num ${p.deathsB < p.deathsA ? 'better' : p.deathsB > p.deathsA ? 'worse' : ''}`}>{p.deathsB}</td>
                      <td className={`num ${p.hitsA < p.hitsB ? 'better' : p.hitsA > p.hitsB ? 'worse' : ''}`}>{p.hitsA}</td>
                      <td className={`num ${p.hitsB < p.hitsA ? 'better' : p.hitsB > p.hitsA ? 'worse' : ''}`}>{p.hitsB}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <p className="muted small">{t('compare.legend')}</p>
        </>
      )}
    </>
  )
}

function value(row: CompareRow, v: number | null, p: PullReport): string {
  switch (row.key) {
    case 'duration':
      return v === null ? '—' : formatDuration(v)
    case 'bossHp':
      return p.result === 'kill' ? t('compare.kill') : v === null ? '—' : formatHp(v)
    case 'firstDeath':
      return v === null ? t('compare.noDeath') : `${clock(v)} · ${display(p.firstDeath?.name ?? '')}`
    case 'lust':
      return v === null ? '—' : clock(v)
    case 'damage':
    case 'healing':
      return v === null ? '—' : formatNumber(v)
    default:
      return v === null ? '—' : String(v)
  }
}
