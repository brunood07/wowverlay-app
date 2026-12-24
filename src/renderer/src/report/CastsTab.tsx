import { useState } from 'react'
import type { StatsBlock } from '../../../shared/types'

export function CastsTab({ block: report }: { block: StatsBlock }) {
  const [onlyInterruptible, setOnlyInterruptible] = useState(true)
  const casts = report.casts.filter((c) => !onlyInterruptible || c.interruptible)

  return (
    <>
      <div className="tab-toolbar">
        <p className="muted small">
          Magias com tempo de conjuração dos inimigos. O log não diz quais são interrompíveis; consideramos
          interrompível a magia que alguém <b>já interrompeu</b> nesta sessão. <b>Passaram</b> = conjuradas até o fim.
        </p>
        <label className="chip">
          <input type="checkbox" checked={onlyInterruptible} onChange={(e) => setOnlyInterruptible(e.target.checked)} />
          Só interrompíveis
        </label>
      </div>
      {casts.length === 0 ? (
        <p className="muted">
          {onlyInterruptible
            ? 'Nenhuma magia interrompível identificada neste pull. Desmarque o filtro para ver todas.'
            : 'Nenhuma magia conjurada por inimigos.'}
        </p>
      ) : (
        <table className="rtable">
          <thead>
            <tr>
              <th>Magia</th>
              <th>Conjurador</th>
              <th className="num">Iniciadas</th>
              <th className="num">Interrompidas</th>
              <th className="num">Passaram</th>
              <th>Quem interrompeu</th>
            </tr>
          </thead>
          <tbody>
            {casts.map((c) => (
              <tr key={c.spellId}>
                <td>
                  <b>{c.ability}</b>
                  {!c.interruptible && <span className="muted small"> (não interrompida)</span>}
                </td>
                <td className="muted">{c.caster}</td>
                <td className="num">{c.started}</td>
                <td className="num">{c.interrupted}</td>
                <td className="num">
                  {c.completed > 0 && c.interruptible ? <span className="tag bad">{c.completed}</span> : c.completed}
                </td>
                <td className="small">
                  {c.interrupters.length === 0 ? (
                    <span className="muted">—</span>
                  ) : (
                    c.interrupters.map((i) => `${i.name} ×${i.count}`).join(', ')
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
