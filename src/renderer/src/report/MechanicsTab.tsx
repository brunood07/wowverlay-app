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
          Dano que a raide recebeu, por habilidade. Mecânicas que acertam <b>muitos jogadores</b> ou que{' '}
          <b>mataram alguém</b> costumam ser as evitáveis. Clique para ver quem foi atingido.
        </p>
        <label className="chip">
          <input type="checkbox" checked={hideMelee} onChange={(e) => setHideMelee(e.target.checked)} />
          Ocultar corpo a corpo
        </label>
      </div>
      {mechanics.length === 0 ? (
        <p className="muted">Nenhum dano recebido registrado.</p>
      ) : (
        <table className="rtable">
          <thead>
            <tr>
              <th>Habilidade</th>
              <th>Origem</th>
              <th className="num">Jogadores</th>
              <th className="num">Acertos</th>
              <th className="num">Dano</th>
              <th className="num">Mortes</th>
            </tr>
          </thead>
          <tbody>
            {mechanics.map((m) => (
              <Fragment key={m.spellId}>
                <tr className="clickable" onClick={() => setOpen(open === m.spellId ? null : m.spellId)}>
                  <td>
                    <b>{m.ability}</b>
                  </td>
                  <td className="muted">{m.source}</td>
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
                            <b>{p.name}</b> {p.hits}× <span className="muted">{formatNumber(p.damage)}</span>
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
          <h3 className="section-h">Debuffs aplicados por inimigos</h3>
          <p className="muted small">Marcações e efeitos que os inimigos colocaram na raide (ex.: alvos de mecânica).</p>
          <table className="rtable">
            <thead>
              <tr>
                <th>Debuff</th>
                <th>Origem</th>
                <th className="num">Jogadores</th>
                <th className="num">Aplicações</th>
                <th>Quem</th>
              </tr>
            </thead>
            <tbody>
              {report.debuffs.map((d) => (
                <tr key={d.spellId}>
                  <td>
                    <b>{d.ability}</b>
                  </td>
                  <td className="muted">{d.source}</td>
                  <td className="num">{d.players.length}</td>
                  <td className="num">{d.applications}</td>
                  <td className="small">
                    {d.players
                      .slice(0, 8)
                      .map((p) => `${p.name}${p.count > 1 ? ` ×${p.count}` : ''}`)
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
