import { Heatmap, InlineBar, TipRow } from './charts'
import { display, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import { Fragment, useState } from 'react'
import type { StatsBlock } from '../../../shared/types'
import { formatNumber, formatSeconds } from '../format'

const HEAT_COLS = 6
const HEAT_ROWS = 15

export function MechanicsTab({ block: report }: { block: StatsBlock }) {
  const [open, setOpen] = useState<string | null>(null)
  const [hideMelee, setHideMelee] = useState(true)
  const total = report.players.length || 1
  const mechanics = report.mechanics.filter((m) => !hideMelee || m.spellId !== 'melee')

  // Mapa de calor: mecânicas evitáveis com mais acertos × quem foi atingido
  const avoidable = report.mechanics
    .filter((m) => m.spellId !== 'melee' && (total <= 1 || m.players.length / total < 0.8))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, HEAT_COLS)
  // Dispells: debuffs que alguém já tirou alguma vez (sessão ou histórico)
  const dispellable = report.debuffs.filter((d) => d.dispellable).sort((a, b) => b.applications - a.applications)
  const totalDispellable = dispellable.reduce((s, d) => s + d.applications, 0)
  const missedDispels = dispellable.reduce((s, d) => s + Math.max(0, d.applications - (d.dispelled ?? 0)), 0)
  const heatRows = new Map<string, { name: string; cells: number[] }>()
  avoidable.forEach((m, col) => {
    for (const p of m.players) {
      const row = heatRows.get(p.guid) ?? { name: p.name, cells: avoidable.map(() => 0) }
      row.cells[col] = p.hits
      heatRows.set(p.guid, row)
    }
  })
  const heat = [...heatRows]
    .map(([guid, r]) => ({ key: guid, label: display(r.name), cells: r.cells, total: r.cells.reduce((s, v) => s + v, 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, HEAT_ROWS)

  return (
    <>
      <div className="tab-toolbar">
        <p className="muted small">
          <Rich text={t('mechanics.intro')} />
        </p>
        <label className="chip">
          <input type="checkbox" checked={hideMelee} onChange={(e) => setHideMelee(e.target.checked)} />
          {t('mechanics.hideMelee')}
        </label>
      </div>
      {avoidable.length > 0 && heat.length > 1 && (
        <section className="chart-card">
          <h3>{t('charts.heat.title')}</h3>
          <p className="muted small chart-sub">{t('charts.heat.sub')}</p>
          <Heatmap
            columns={avoidable.map((m) => display(m.ability))}
            rows={heat}
            cellTip={(row, col, v) => (
              <>
                <div className="tip-title">
                  {row.label} · {display(avoidable[col].ability)}
                </div>
                <TipRow value={v} label={t('mechanics.col.hits')} />
              </>
            )}
          />
        </section>
      )}
      {mechanics.length === 0 ? (
        <p className="muted">{t('mechanics.none')}</p>
      ) : (
        <table className="rtable">
          <thead>
            <tr>
              <th>{t('mechanics.col.ability')}</th>
              <th>{t('mechanics.col.source')}</th>
              <th className="num">{t('mechanics.col.players')}</th>
              <th className="num">{t('mechanics.col.hits')}</th>
              <th className="num">{t('mechanics.col.damage')}</th>
              <th className="num">{t('mechanics.col.deaths')}</th>
            </tr>
          </thead>
          <tbody>
            {mechanics.map((m) => (
              <Fragment key={m.spellId}>
                <tr className="clickable" onClick={() => setOpen(open === m.spellId ? null : m.spellId)}>
                  <td>
                    <b>{display(m.ability)}</b>
                  </td>
                  <td className="muted">{display(m.source)}</td>
                  <td className="num cell-bar">
                    <InlineBar value={m.players.length} max={total} />
                    {m.players.length}
                    <span className="muted">/{total}</span>
                  </td>
                  <td className="num">{m.hits}</td>
                  <td className="num">{formatNumber(m.damage)}</td>
                  <td className="num">{m.killingBlows > 0 ? <span className="tag bad">{m.killingBlows}</span> : '—'}</td>
                </tr>
                {open === m.spellId && (
                  <tr className="detail-row">
                    <td colSpan={6}>
                      <div className="player-chips">
                        {m.players.map((p) => (
                          <span key={p.guid} className="pchip">
                            <b>{display(p.name)}</b> {p.hits}× <span className="muted">{formatNumber(p.damage)}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}

      {dispellable.length > 0 && (
        <>
          <h3 className="section-h">{t('dispels.title')}</h3>
          <p className="muted small">{t('dispels.hint')}</p>
          {missedDispels > 0 && (
            <p className="callout">
              <Rich text={t('dispels.summary', { n: missedDispels, total: totalDispellable })} />
            </p>
          )}
          <table className="rtable">
            <thead>
              <tr>
                <th>{t('mechanics.col.debuff')}</th>
                <th className="num">{t('mechanics.col.applications')}</th>
                <th className="num">{t('dispels.col.dispelled')}</th>
                <th className="num">{t('dispels.col.time')}</th>
                <th>{t('dispels.col.who')}</th>
              </tr>
            </thead>
            <tbody>
              {dispellable.map((d) => {
                const done = d.dispelled ?? 0
                const pct = d.applications ? Math.round((done / d.applications) * 100) : 0
                return (
                  <tr key={d.spellId}>
                    <td>
                      <b>{display(d.ability)}</b> <span className="muted small">· {display(d.source)}</span>
                    </td>
                    <td className="num">{d.applications}</td>
                    <td className={`num ${pct >= 90 ? 'better' : pct < 60 ? 'worse' : ''}`}>
                      {done} <span className="muted small">({pct}%)</span>
                    </td>
                    <td className="num">{d.dispelMs != null ? formatSeconds(d.dispelMs) : '—'}</td>
                    <td className="small">
                      {(d.dispellers ?? []).length
                        ? d.dispellers!.slice(0, 6).map((p) => `${display(p.name)} ×${p.count}`).join(', ')
                        : <span className="muted">{t('dispels.nobody')}</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}

      {report.debuffs.length > 0 && (
        <>
          <h3 className="section-h">{t('mechanics.debuffs')}</h3>
          <p className="muted small">{t('mechanics.debuffsHint')}</p>
          <table className="rtable">
            <thead>
              <tr>
                <th>{t('mechanics.col.debuff')}</th>
                <th>{t('mechanics.col.source')}</th>
                <th className="num">{t('mechanics.col.players')}</th>
                <th className="num">{t('mechanics.col.applications')}</th>
                <th>{t('mechanics.col.who')}</th>
              </tr>
            </thead>
            <tbody>
              {report.debuffs.map((d) => (
                <tr key={d.spellId}>
                  <td>
                    <b>{display(d.ability)}</b>
                  </td>
                  <td className="muted">{display(d.source)}</td>
                  <td className="num">{d.players.length}</td>
                  <td className="num">{d.applications}</td>
                  <td className="small">
                    {d.players
                      .slice(0, 8)
                      .map((p) => `${display(p.name)}${p.count > 1 ? ` ×${p.count}` : ''}`)
                      .join(', ')}
                    {d.players.length > 8 && <span className="muted"> +{d.players.length - 8}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
