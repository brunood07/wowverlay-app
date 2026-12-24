import { Fragment, useState } from 'react'
import type { PullDeath, StatsBlock } from '../../../shared/types'
import { formatDuration, formatNumber, formatSeconds } from '../format'

export function DeathsTab({ block, showContext = false }: { block: StatsBlock; showContext?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const cols = showContext ? 8 : 7

  if (block.deaths.length === 0) return <p className="muted">Ninguém morreu.</p>

  return (
    <>
      <p className="muted small">
        {showContext
          ? 'Todas as mortes da run, em ordem, com o chefe (ou trash) em que aconteceram.'
          : 'Em ordem de morte. A primeira morte costuma ser a que inicia o wipe.'}{' '}
        Clique numa linha para ver os últimos 10 s antes da morte.
      </p>
      <table className="rtable">
        <thead>
          <tr>
            <th>#</th>
            <th>Tempo</th>
            {showContext && <th>Onde</th>}
            <th>Jogador</th>
            <th>Golpe final</th>
            <th className="num">Dano</th>
            <th className="num">Overkill</th>
            <th>Defensivo (30 s antes)</th>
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
                  <td>{d.context === 'Trash' ? <span className="muted">Trash</span> : <b>{d.context}</b>}</td>
                )}
                <td>
                  <b>{d.name}</b>
                </td>
                <td>
                  {d.ability}
                  {d.source && <span className="muted"> · {d.source}</span>}
                </td>
                <td className="num">{d.amount ? formatNumber(d.amount) : '—'}</td>
                <td className="num">{d.overkill ? formatNumber(d.overkill) : '—'}</td>
                <td>
                  {d.defensives.length === 0 ? (
                    <span className="tag bad">nenhum</span>
                  ) : (
                    d.defensives.map((x, i) => (
                      <span key={i} className="tag ok" title={`${formatSeconds(x.offsetMs)} antes da morte`}>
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
  if (death.recap.length === 0) return <p className="muted small">Sem eventos registrados nos 10 s antes da morte.</p>
  return (
    <table className="rtable inner">
      <thead>
        <tr>
          <th>Antes</th>
          <th>Evento</th>
          <th>Origem</th>
          <th className="num">Valor</th>
          <th>Vida</th>
        </tr>
      </thead>
      <tbody>
        {death.recap.map((r, i) => (
          <tr key={i} className={r.kind}>
            <td className="mono">{formatSeconds(r.offsetMs)}</td>
            <td>{r.ability}</td>
            <td className="muted">{r.source}</td>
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
