import { InlineBar } from './charts'
import { display, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import type { PlayerBreakdown } from '../../../shared/types'
import { formatNumber } from '../format'

export function PlayersTab({
  breakdown,
  scope: rawScope
}: {
  breakdown: PlayerBreakdown | null
  scope: 'boss' | 'run' | 'raid'
}) {
  // Raide soma pulls de chefe como o modo chefe (com a regra de dano de raide toda)
  const scope = rawScope === 'raid' ? 'boss' : rawScope
  if (!breakdown) return <p className="muted">{t('common.loading')}</p>
  if (breakdown.players.length === 0) return <p className="muted">{t('players.none')}</p>
  const maxHits = Math.max(1, ...breakdown.players.map((p) => p.avoidableHits))

  return (
    <>
      <p className="muted small">
        <Rich
          text={
            (scope === 'boss'
              ? t(rawScope === 'raid' ? 'players.sumRaid' : 'players.sumBoss', { n: breakdown.blocks })
              : t('players.sumRun')) +
            ' ' +
            (scope === 'boss' ? t('players.avoidableBoss') : t('players.avoidableRun'))
          }
        />
      </p>
      <table className="rtable">
        <thead>
          <tr>
            <th>{t('deaths.col.player')}</th>
            {scope === 'boss' && <th className="num">{t('players.col.pulls')}</th>}
            <th className="num">{t('report.col.deaths')}</th>
            <th className="num" title={t('players.col.firstDeathHint')}>
              {t('players.col.firstDeath')}
            </th>
            <th className="num" title={t('players.col.noDefensiveHint')}>
              {t('players.col.noDefensive')}
            </th>
            <th className="num">{t('players.col.kicks')}</th>
            <th className="num">{t('players.col.avoidableHits')}</th>
            <th className="num">{t('players.col.avoidableDamage')}</th>
            <th title={t('players.col.topMechanicsHint')}>{t('players.col.topMechanics')}</th>
          </tr>
        </thead>
        <tbody>
          {breakdown.players.map((p) => (
            <tr key={p.guid}>
              <td>
                <b>{display(p.name)}</b>
              </td>
              {scope === 'boss' && <td className="num">{p.pulls}</td>}
              <td className="num">{p.deaths || '—'}</td>
              <td className="num">{p.firstDeaths ? <span className="tag bad">{p.firstDeaths}</span> : '—'}</td>
              <td className="num">{p.deathsNoDefensive ? <span className="tag bad">{p.deathsNoDefensive}</span> : '—'}</td>
              <td className="num">{p.interrupts || '—'}</td>
              <td className="num cell-bar">
                <InlineBar value={p.avoidableHits} max={maxHits} />
                <b>{p.avoidableHits}</b>
              </td>
              <td className="num">{p.avoidableDamage ? formatNumber(p.avoidableDamage) : '—'}</td>
              <td className="mech-cell">
                {p.topMechanics.length === 0 ? (
                  <span className="muted">—</span>
                ) : (
                  <ul className="mech-list">
                    {p.topMechanics.map((m) => (
                      <li key={m.ability} title={`${m.ability} ×${m.hits}`}>
                        <span className="mech-name">{m.ability}</span>
                        <span className="mech-count">×{m.hits}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {breakdown.raidWide.length > 0 && (
        <p className="muted small">
          {t('players.raidWide')}{' '}
          {breakdown.raidWide.map((m) => `${display(m.ability)} (${m.coveragePct}%)`).join(', ')}.
        </p>
      )}
    </>
  )
}
