import { useEffect, useMemo, useState } from 'react'
import { display, intlTag, t, tn } from '../../../shared/i18n'
import { bossSplits, comparePace, pickReference, worstSegment } from '../../../shared/pace'
import type { RunReport, RunSummary } from '../../../shared/types'
import { clock } from '../../../shared/verdict'
import { Rich } from '../Rich'

/** Data da run (horário do log, tratado como UTC) */
const dayOf = (time: number) => new Date(time).toLocaleDateString(intlTag(), { timeZone: 'UTC', day: '2-digit', month: '2-digit' })

/** "+1:20" / "−0:30" (atrás / à frente) */
const signed = (ms: number) => `${ms > 0 ? '+' : ms < 0 ? '−' : '±'}${clock(Math.abs(ms))}`

/** Ritmo da dungeon: o tempo até cada chefe comparado com a sua melhor run da mesma dungeon. */
export function PaceTab({ run, runs }: { run: RunReport; runs: RunSummary[] }) {
  const refSummary = useMemo(() => pickReference(run, runs), [run.id, runs])
  const [ref, setRef] = useState<RunReport | null>(null)
  useEffect(() => {
    if (!refSummary) return setRef(null)
    let alive = true
    void window.api.getRun(refSummary.id).then((r) => alive && setRef(r))
    return () => {
      alive = false
    }
  }, [refSummary?.id])
  return <PaceView run={run} refRun={refSummary ? ref : null} />
}

/** Desenho do ritmo (separado do carregamento) */
export function PaceView({ run, refRun }: { run: RunReport; refRun: RunReport | null }) {
  const splits = useMemo(() => bossSplits(run), [run])
  const rows = useMemo(() => (refRun ? comparePace(splits, bossSplits(refRun)) : []), [splits, refRun])
  const worst = worstSegment(rows)
  // O que aconteceu no pior trecho: wipes de chefe e mortes entre o kill anterior e este
  const why = useMemo(() => {
    if (!worst) return null
    const from = worst.index === 0 ? 0 : rows[worst.index - 1]!.atMs
    const to = worst.row.atMs
    const wipes = run.bosses.filter(
      (b) => b.result === 'wipe' && typeof b.startedAt === 'number' && b.startedAt - run.startedAt >= from && b.startedAt - run.startedAt <= to
    ).length
    const deaths = run.deaths.filter((d) => d.offsetMs >= from && d.offsetMs <= to).length
    return [wipes ? tn('pace.wipes', wipes) : null, deaths ? tn('pace.deaths', deaths) : null].filter(Boolean).join(' · ')
  }, [worst?.index, rows, run])

  if (splits.length === 0) return <p className="muted">{t('pace.noSplits')}</p>

  const refName = refRun
    ? `${refRun.keyLevel ? `+${refRun.keyLevel} · ` : ''}${clock(refRun.durationMs)} · ${dayOf(refRun.startedAt)}`
    : ''
  const finalDelta = refRun && run.result === 'completed' ? run.durationMs - refRun.durationMs : null
  const otherLevel = refRun && refRun.keyLevel !== run.keyLevel

  return (
    <>
      <p className="muted small">{refRun ? t('pace.intro', { ref: refName }) : t('pace.noRef')}</p>
      {refRun && otherLevel && <p className="muted small">{t('pace.otherLevel')}</p>}

      {worst && (
        <p className="callout">
          <Rich
            text={t('pace.worst', {
              from: worst.index === 0 ? t('pace.start') : display(rows[worst.index - 1]!.name),
              to: display(worst.row.name),
              lost: clock(worst.row.segmentMs!)
            })}
          />
          {why && <span className="muted"> ({t('pace.why', { what: why })})</span>}
        </p>
      )}

      <table className="rtable">
        <thead>
          <tr>
            <th>{t('pace.col.boss')}</th>
            <th className="num">{t('pace.col.time')}</th>
            {refRun && <th className="num">{t('pace.col.best')}</th>}
            {refRun && <th className="num">{t('pace.col.delta')}</th>}
            {refRun && <th className="num">{t('pace.col.segment')}</th>}
          </tr>
        </thead>
        <tbody>
          {(refRun ? rows : splits.map((s) => ({ ...s, refAtMs: null, deltaMs: null, segmentMs: null }))).map((r, i) => (
            <tr key={`${r.name}-${i}`} className={worst?.index === i ? 'selected' : ''}>
              <td>
                <span className="seq-idx">{i + 1}</span> <b>{display(r.name)}</b>
              </td>
              <td className="num mono">{clock(r.atMs)}</td>
              {refRun && <td className="num mono muted">{r.refAtMs !== null ? clock(r.refAtMs) : '—'}</td>}
              {refRun && (
                <td className={`num mono ${r.deltaMs === null ? '' : r.deltaMs > 0 ? 'worse' : 'better'}`}>
                  {r.deltaMs !== null ? signed(r.deltaMs) : '—'}
                </td>
              )}
              {refRun && (
                <td className={`num mono small ${r.segmentMs === null ? '' : r.segmentMs > 0 ? 'worse' : 'better'}`}>
                  {r.segmentMs !== null ? signed(r.segmentMs) : '—'}
                </td>
              )}
            </tr>
          ))}
          {finalDelta !== null && (
            <tr className="pace-end">
              <td>
                <b>{t('pace.end')}</b>
              </td>
              <td className="num mono">{clock(run.durationMs)}</td>
              <td className="num mono muted">{clock(refRun!.durationMs)}</td>
              <td className={`num mono ${finalDelta > 0 ? 'worse' : 'better'}`}>{signed(finalDelta)}</td>
              <td />
            </tr>
          )}
        </tbody>
      </table>
      <p className="muted small">{t('pace.note')}</p>
    </>
  )
}
