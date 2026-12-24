import { display, t } from '../../../shared/i18n'
import { Fragment, useState } from 'react'
import type { PullDeath, StatsBlock } from '../../../shared/types'
import { formatDuration, formatNumber, formatSeconds } from '../format'

export function DeathsTab({ block, showContext = false }: { block: StatsBlock; showContext?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const cols = showContext ? 8 : 7

  if (block.deaths.length === 0) return <p className="muted">{t('deaths.none')}</p>

  return (
    <>
      <p className="muted small">
        {showContext ? t('deaths.introRun') : t('deaths.introPull')} {t('deaths.clickHint')}
      </p>
      <table className="rtable">
        <thead>
          <tr>
            <th>#</th>
            <th>{t('deaths.col.time')}</th>
            {showContext && <th>{t('deaths.col.where')}</th>}
            <th>{t('deaths.col.player')}</th>
            <th>{t('deaths.col.killingBlow')}</th>
            <th className="num">{t('deaths.col.damage')}</th>
            <th className="num">{t('deaths.col.overkill')}</th>
            <th>{t('deaths.col.defensive')}</th>
          </tr>
        </thead>
        <tbody>
          {block.deaths.map((d) => (
            <Fragment key={d.order}>
              <tr
                className={`clickable ${d.order === 1 && !showContext ? 'first' : ''}`}
                onClick={() => setOpen(open === d.order ? null : d.order)}
              >
                <td>{d.order}</td>
                <td className="mono">{formatDuration(d.offsetMs)}</td>
                {showContext && (
                  <td>{d.context === 'Trash' ? <span className="muted">{display('Trash')}</span> : <b>{d.context && display(d.context)}</b>}</td>
                )}
                <td>
                  <b>{display(d.name)}</b>
                </td>
                <td>
                  {display(d.ability)}
                  {d.source && <span className="muted"> · {display(d.source)}</span>}
                </td>
                <td className="num">{d.amount ? formatNumber(d.amount) : '—'}</td>
                <td className="num">{d.overkill ? formatNumber(d.overkill) : '—'}</td>
                <td>
                  {d.defensives.length === 0 ? (
                    <span className="tag bad">{t('deaths.noneDefensive')}</span>
                  ) : (
                    d.defensives.map((x, i) => (
                      <span key={i} className="tag ok" title={t('deaths.beforeDeath', { s: formatSeconds(x.offsetMs) })}>
                        {x.ability}
                      </span>
                    ))
                  )}
                </td>
              </tr>
              {open === d.order && (
                <tr className="detail-row">
                  <td colSpan={cols}>
                    <Recap death={d} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  )
}

function Recap({ death }: { death: PullDeath }) {
  if (death.recap.length === 0) return <p className="muted small">{t('deaths.noRecap')}</p>
  return (
    <table className="rtable inner">
      <thead>
        <tr>
          <th>{t('deaths.recap.before')}</th>
          <th>{t('deaths.recap.event')}</th>
          <th>{t('deaths.recap.source')}</th>
          <th className="num">{t('deaths.recap.value')}</th>
          <th>{t('deaths.recap.hp')}</th>
        </tr>
      </thead>
      <tbody>
        {death.recap.map((r, i) => (
          <tr key={i} className={r.kind}>
            <td className="mono">{formatSeconds(r.offsetMs)}</td>
            <td>{display(r.ability)}</td>
            <td className="muted">{display(r.source)}</td>
            <td className={`num ${r.kind === 'hit' ? 'neg' : 'pos'}`}>
              {r.kind === 'hit' ? '−' : '+'}
              {formatNumber(r.amount)}
            </td>
            <td className="hp-cell">
              {r.hpPct === null ? (
                <span className="muted">—</span>
              ) : (
                <>
                  <span className="hp-bar">
                    <span style={{ width: `${Math.max(0, Math.min(100, r.hpPct))}%` }} />
                  </span>
                  <span className="mono">{Math.round(r.hpPct)}%</span>
                </>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
