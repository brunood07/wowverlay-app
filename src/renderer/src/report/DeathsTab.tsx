import { HpChart, RankBars, TipRow } from './charts'
import { display, t } from '../../../shared/i18n'
import { Fragment, useState } from 'react'
import type { PullDeath, StatsBlock } from '../../../shared/types'
import { formatDuration, formatNumber, formatSeconds } from '../format'

const MAX_CAUSES = 6

/** Defensivos sem os consumíveis (a pedra de vida tem coluna própria) */
const ownDefensives = (d: PullDeath) => d.defensives.filter((x) => !d.consumables?.some((c) => c.ability === x.ability))
const MIN_DEATHS_FOR_CAUSES = 3

export function DeathsTab({ block, showContext = false }: { block: StatsBlock; showContext?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  // Pulls salvos antes da 0.1.1 não têm consumíveis: a coluna some
  const hasConsumables = block.deaths.some((d) => d.consumables !== undefined)
  const cols = (showContext ? 8 : 7) + (hasConsumables ? 1 : 0)
  const withoutConsumable = block.deaths.filter((d) => d.consumables && d.consumables.length === 0).length

  if (block.deaths.length === 0) return <p className="muted">{t('deaths.none')}</p>

  // Causas de morte: golpe final mais comum (com quem morreu para ele)
  const causes = new Map<string, string[]>()
  for (const d of block.deaths) causes.set(d.ability, [...(causes.get(d.ability) ?? []), d.name])
  const topCauses = [...causes].sort((a, b) => b[1].length - a[1].length).slice(0, MAX_CAUSES)

  return (
    <>
      <p className="muted small">
        {showContext ? t('deaths.introRun') : t('deaths.introPull')} {t('deaths.clickHint')}
      </p>
      {hasConsumables && withoutConsumable > 0 && (
        <p className="callout">{t('deaths.consumablesSummary', { n: withoutConsumable, total: block.deaths.length })}</p>
      )}
      {block.deaths.length >= MIN_DEATHS_FOR_CAUSES && causes.size > 1 && (
        <section className="chart-card">
          <h3>{t('charts.causes.title')}</h3>
          <p className="muted small chart-sub">{t('charts.causes.sub')}</p>
          <RankBars
            rows={topCauses.map(([ability, names]) => ({
              key: ability,
              label: display(ability),
              value: names.length,
              tip: (
                <>
                  <div className="tip-title">{display(ability)}</div>
                  <TipRow value={names.length} label={t('report.col.deaths')} />
                  <div className="tip-names">{[...new Set(names)].map(display).join(', ')}</div>
                </>
              )
            }))}
          />
        </section>
      )}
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
            {hasConsumables && <th>{t('deaths.col.consumable')}</th>}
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
                  ) : ownDefensives(d).length === 0 ? (
                    // só a pedra de vida, que já aparece na coluna de consumíveis
                    <span className="muted">—</span>
                  ) : (
                    ownDefensives(d).map((x, i) => (
                      <span key={i} className="tag ok" title={t('deaths.beforeDeath', { s: formatSeconds(x.offsetMs) })}>
                        {x.ability}
                      </span>
                    ))
                  )}
                </td>
                {hasConsumables && (
                  <td>
                    {!d.consumables ? (
                      <span className="muted">—</span>
                    ) : d.consumables.length === 0 ? (
                      <span className="tag warn">{t('deaths.noConsumable')}</span>
                    ) : (
                      d.consumables.map((x, i) => (
                        <span key={i} className="tag ok" title={`${x.ability} · ${t('deaths.beforeDeath', { s: formatSeconds(x.offsetMs) })}`}>
                          {t(x.kind === 'potion' ? 'deaths.potion' : 'deaths.healthstone')}
                        </span>
                      ))
                    )}
                  </td>
                )}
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
    <>
    {death.recap.some((r) => r.hpPct !== null) && (
      <div className="recap-chart">
        <HpChart
          points={death.recap.map((r) => ({
            t: r.offsetMs,
            hp: r.hpPct,
            kind: r.kind,
            tip: (
              <>
                <div className="tip-title">
                  {formatSeconds(r.offsetMs)} · {display(r.source)}
                </div>
                <TipRow value={`${r.kind === 'hit' ? '−' : '+'}${formatNumber(r.amount)}`} label={display(r.ability)} />
                {r.hpPct !== null && <TipRow value={`${Math.round(r.hpPct)}%`} label={t('deaths.recap.hp')} />}
              </>
            )
          }))}
        />
      </div>
    )}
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
    </>
  )
}
