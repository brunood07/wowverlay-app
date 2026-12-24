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
  if (run.bosses.length === 0) return <p className="muted">Nenhum chefe puxado.</p>
  const groups = consecutive(run.bosses)

  return (
    <>
      <p className="muted small">
        Na ordem em que foram puxados. Pulls seguidos do mesmo chefe aparecem juntos. Clique num pull para abrir o
        detalhe em Chefes.
      </p>
      <table className="rtable seq">
        <thead>
          <tr>
            <th>Hora</th>
            <th>Tentativa</th>
            <th>Resultado</th>
            <th className="num">Vida do chefe</th>
            <th className="num">Duração</th>
            <th className="num">Mortes</th>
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
                    <b>{g.name}</b>
                    <span className="muted">
                      {' '}
                      · {g.pulls.length} {g.pulls.length === 1 ? 'pull' : 'pulls'}
                      {wipes.length > 0 && ` · ${wipes.length} ${wipes.length === 1 ? 'wipe' : 'wipes'}`}
                      {best !== null && !kill && ` · melhor ${formatHp(best)}`}
                    </span>
                    {kill && <span className="tag ok seq-kill">kill na {g.pulls.indexOf(kill) + 1}ª</span>}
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
