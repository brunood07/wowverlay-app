import { display, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import { Fragment, useState } from 'react'
import type { StatsBlock } from '../../../shared/types'
import { formatNumber } from '../format'

export function MechanicsTab({ block: report }: { block: StatsBlock }) {
  const [open, setOpen] = useState<string | null>(null)
  const [hideMelee, setHideMelee] = useState(true)
  const total = report.players.length || 1
  const mechanics = report.mechanics.filter((m) => !hideMelee || m.spellId !== 'melee')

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
                  <td className="num">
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
