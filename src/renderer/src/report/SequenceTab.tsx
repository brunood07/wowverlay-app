import { display, t, tn } from '../../../shared/i18n'
import { Fragment } from 'react'
import type { RunBoss, RunReport } from '../../../shared/types'
import { formatDuration } from '../format'
import { formatHp, resultLabel } from '../pulls'
import { logTime } from './Report'

/**
 * Sequência dos chefes na ordem em que foram puxados. Pulls seguidos do mesmo chefe ficam
 * agrupados, com um resumo (tentativas, melhor %, kill). Clicar abre o pull em "Chefes".
 */
export function SequenceTab({ run, onOpenPull }: { run: RunReport; onOpenPull: (pullId: string) => void }) {
  if (run.bosses.length === 0) return <p className="muted">{t('sequence.none')}</p>
  const groups = consecutive(run.bosses)

  return (
    <>
      <p className="muted small">{t('sequence.intro')}</p>
      <table className="rtable seq">
        <thead>
          <tr>
            <th>{t('sequence.col.time')}</th>
            <th>{t('sequence.col.attempt')}</th>
            <th>{t('report.col.result')}</th>
            <th className="num">{t('report.col.bossHp')}</th>
            <th className="num">{t('report.col.duration')}</th>
            <th className="num">{t('report.col.deaths')}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g, gi) => {
            const kill = g.pulls.find((p) => p.result === 'kill')
            const wipes = g.pulls.filter((p) => p.result === 'wipe')
            const best = wipes.reduce<number | null>(
              (m, p) => (p.bossHpPct == null ? m : m === null ? p.bossHpPct : Math.min(m, p.bossHpPct)),
              null
            )
            return (
              <Fragment key={`${g.name}-${gi}`}>
                <tr className="seq-group">
                  <td colSpan={6}>
                    <span className="seq-idx">{gi + 1}</span>
                    <b>{display(g.name)}</b>
                    <span className="muted">
                      {' '}
                      · {tn('sequence.pulls', g.pulls.length)}
                      {wipes.length > 0 && ` · ${tn('discord.wipes', wipes.length)}`}
                      {best !== null && !kill && ` · ${t('discord.best', { hp: formatHp(best) })}`}
                    </span>
                    {kill && <span className="tag ok seq-kill">{t('sequence.killAt', { n: g.pulls.indexOf(kill) + 1 })}</span>}
                  </td>
                </tr>
                {g.pulls.map((p) => {
                  const res = resultLabel(p)
                  return (
                    <tr key={p.pullId} className="clickable seq-pull" onClick={() => onOpenPull(p.pullId)}>
                      <td className="mono muted">{p.startedAt ? logTime(p.startedAt).split(' ').pop() : '—'}</td>
                      <td>#{p.attempt}</td>
                      <td>
                        <span className={`badge ${res.cls}`}>{res.text}</span>
                      </td>
                      <td className="num">{p.result === 'wipe' ? formatHp(p.bossHpPct ?? null) : '—'}</td>
                      <td className="num">{formatDuration(p.durationMs)}</td>
                      <td className="num">{p.deathCount ? <span className="sr-deaths">{p.deathCount}</span> : '—'}</td>
                    </tr>
                  )
                })}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

function consecutive(bosses: RunBoss[]): { name: string; pulls: RunBoss[] }[] {
  const out: { name: string; pulls: RunBoss[] }[] = []
  for (const b of bosses) {
    const last = out[out.length - 1]
    if (last && last.name === b.name) last.pulls.push(b)
    else out.push({ name: b.name, pulls: [b] })
  }
  return out
}
