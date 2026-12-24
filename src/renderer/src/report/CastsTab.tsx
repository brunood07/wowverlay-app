import { SplitBar } from './charts'
import { display, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import { useState } from 'react'
import type { StatsBlock } from '../../../shared/types'

export function CastsTab({ block: report }: { block: StatsBlock }) {
  const [onlyInterruptible, setOnlyInterruptible] = useState(true)
  const casts = report.casts.filter((c) => !onlyInterruptible || c.interruptible)

  return (
    <>
      <div className="tab-toolbar">
        <p className="muted small">
          <Rich text={t('casts.intro')} />
        </p>
        <label className="chip">
          <input type="checkbox" checked={onlyInterruptible} onChange={(e) => setOnlyInterruptible(e.target.checked)} />
          {t('casts.onlyInterruptible')}
        </label>
      </div>
      {casts.length === 0 ? (
        <p className="muted">
          {onlyInterruptible
            ? t('casts.noneInterruptible')
            : t('casts.none')}
        </p>
      ) : (
        <table className="rtable">
          <thead>
            <tr>
              <th>{t('casts.col.spell')}</th>
              <th>{t('casts.col.caster')}</th>
              <th className="num">{t('casts.col.started')}</th>
              <th className="num">{t('casts.col.interrupted')}</th>
              <th className="num">{t('casts.col.completed')}</th>
              <th title={t('charts.casts.hint')}>{t('charts.casts.split')}</th>
              <th>{t('casts.col.interrupters')}</th>
            </tr>
          </thead>
          <tbody>
            {casts.map((c) => (
              <tr key={c.spellId}>
                <td>
                  <b>{display(c.ability)}</b>
                  {!c.interruptible && <span className="muted small"> {t('casts.notInterrupted')}</span>}
                </td>
                <td className="muted">{display(c.caster)}</td>
                <td className="num">{c.started}</td>
                <td className="num">{c.interrupted}</td>
                <td className="num">
                  {c.completed > 0 && c.interruptible ? <span className="tag bad">{c.completed}</span> : c.completed}
                </td>
                <td>
                  {c.interruptible && <SplitBar a={c.interrupted} b={c.completed} />}
                  {c.interruptible && c.interrupted + c.completed > 0 && (
                    <span className="muted small">{Math.round((c.interrupted / (c.interrupted + c.completed)) * 100)}%</span>
                  )}
                </td>
                <td className="small">
                  {c.interrupters.length === 0 ? (
                    <span className="muted">—</span>
                  ) : (
                    c.interrupters.map((i) => `${display(i.name)} ×${i.count}`).join(', ')
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
