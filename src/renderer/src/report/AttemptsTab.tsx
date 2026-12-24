import type { PullSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { formatHp, resultLabel } from '../pulls'

export function AttemptsTab({
  pulls,
  selectedId,
  onSelect
}: {
  pulls: PullSummary[]
  selectedId: string
  onSelect: (id: string) => void
}) {
  const done = pulls.filter((p) => p.result !== 'inProgress')
  const wipes = done.filter((p) => p.result === 'wipe')
  const best = wipes.reduce<PullSummary | null>(
    (b, p) => (p.bossHpPct === null ? b : !b || b.bossHpPct === null || p.bossHpPct < b.bossHpPct ? p : b),
    null
  )
  const kills = done.length - wipes.length
  const avgDuration = done.length ? done.reduce((s, p) => s + p.durationMs, 0) / done.length : 0

  // Primeira morte mais comum entre os wipes: aponta o problema recorrente
  const firstDeathCause = new Map<string, number>()
  for (const p of wipes) if (p.firstDeath) firstDeathCause.set(p.firstDeath.ability, (firstDeathCause.get(p.firstDeath.ability) ?? 0) + 1)
  const recurring = [...firstDeathCause].sort((a, b) => b[1] - a[1])[0]

  return (
    <>
      <div className="stat-tiles left">
        <div className="tile">
          <span className="tile-label">Tentativas</span>
          <span className="tile-value">{done.length}</span>
        </div>
        <div className="tile">
          <span className="tile-label">Kills</span>
          <span className="tile-value">{kills}</span>
        </div>
        <div className="tile">
          <span className="tile-label">Melhor wipe</span>
          <span className="tile-value">{best ? formatHp(best.bossHpPct) : '—'}</span>
        </div>
        <div className="tile">
          <span className="tile-label">Duração média</span>
          <span className="tile-value">{formatDuration(avgDuration)}</span>
        </div>
      </div>
      {recurring && recurring[1] > 1 && (
        <p className="callout">
          Em <b>{recurring[1]}</b> de {wipes.length} wipes a primeira morte foi por <b>{recurring[0]}</b>.
        </p>
      )}
      <table className="rtable">
        <thead>
          <tr>
            <th>#</th>
            <th>Resultado</th>
            <th className="num">Vida do chefe</th>
            <th className="num">Duração</th>
            <th className="num">Mortes</th>
            <th>1ª morte</th>
            <th className="num">Kicks perdidos</th>
          </tr>
        </thead>
        <tbody>
          {pulls.map((p) => {
            const res = resultLabel(p)
            return (
              <tr key={p.id} className={`clickable ${p.id === selectedId ? 'selected' : ''}`} onClick={() => onSelect(p.id)}>
                <td>
                  {p.attempt}
                  {best?.id === p.id && <span className="tag ok">melhor</span>}
                </td>
                <td>
                  <span className={`badge ${res.cls}`}>{res.text}</span>
                </td>
                <td className="num">{p.result === 'wipe' ? formatHp(p.bossHpPct) : '—'}</td>
                <td className="num">{formatDuration(p.durationMs)}</td>
                <td className="num">{p.deathCount}</td>
                <td>
                  {p.firstDeath ? (
                    <>
                      {p.firstDeath.name} <span className="muted">· {p.firstDeath.ability} ({formatDuration(p.firstDeath.offsetMs)})</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="num">{p.missedInterrupts}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}
