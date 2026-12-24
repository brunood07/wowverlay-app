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
  const blocksLabel = rawScope === 'raid' ? 'pulls de chefe desta raide' : 'tentativas deste chefe'
  if (!breakdown) return <p className="muted">Carregando…</p>
  if (breakdown.players.length === 0) return <p className="muted">Nenhum jogador registrado.</p>

  return (
    <>
      <p className="muted small">
        {scope === 'boss'
          ? `Somando ${breakdown.blocks} ${blocksLabel}.`
          : 'Somando a run inteira (chefes e trash).'}{' '}
        <b>Acertos evitáveis</b> ={' '}
        {scope === 'boss'
          ? 'dano de mecânicas, sem contar corpo a corpo nem o que acerta quase o grupo todo em toda tentativa.'
          : 'dano de mecânicas, sem contar corpo a corpo (numa run inteira não dá para separar o dano inevitável).'}{' '}
        Ordenado por quem mais tomou.
      </p>
      <table className="rtable">
        <thead>
          <tr>
            <th>Jogador</th>
            {scope === 'boss' && <th className="num">Pulls</th>}
            <th className="num">Mortes</th>
            <th className="num" title="Vezes em que foi o primeiro a morrer">
              1ª morte
            </th>
            <th className="num" title="Mortes sem defensivo nos 30 s anteriores">
              Sem defensivo
            </th>
            <th className="num">Kicks</th>
            <th className="num">Acertos evitáveis</th>
            <th className="num">Dano evitável</th>
            <th>Principais mecânicas</th>
          </tr>
        </thead>
        <tbody>
          {breakdown.players.map((p) => (
            <tr key={p.guid}>
              <td>
                <b>{p.name}</b>
              </td>
              {scope === 'boss' && <td className="num">{p.pulls}</td>}
              <td className="num">{p.deaths || '—'}</td>
              <td className="num">{p.firstDeaths ? <span className="tag bad">{p.firstDeaths}</span> : '—'}</td>
              <td className="num">{p.deathsNoDefensive ? <span className="tag bad">{p.deathsNoDefensive}</span> : '—'}</td>
              <td className="num">{p.interrupts || '—'}</td>
              <td className="num">
                <b>{p.avoidableHits}</b>
              </td>
              <td className="num">{p.avoidableDamage ? formatNumber(p.avoidableDamage) : '—'}</td>
              <td className="small">
                {p.topMechanics.length === 0 ? (
                  <span className="muted">—</span>
                ) : (
                  p.topMechanics.map((m) => (
                    <span key={m.ability} className="pchip">
                      {m.ability} <span className="muted">×{m.hits}</span>
                    </span>
                  ))
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {breakdown.raidWide.length > 0 && (
        <p className="muted small">
          Considerado dano de grupo todo (fora da conta):{' '}
          {breakdown.raidWide.map((m) => `${m.ability} (${m.coveragePct}%)`).join(', ')}.
        </p>
      )}
    </>
  )
}
