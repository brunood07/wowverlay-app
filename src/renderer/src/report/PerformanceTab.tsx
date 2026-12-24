import type { PlayerPerformance, StatsBlock } from '../../../shared/types'
import { formatNumber, formatPercent } from '../format'

interface Props {
  block: StatsBlock
  /** Tempo usado para DPS/HPS (pull: duração; run: tempo em combate) */
  durationMs: number
  rateNote: string
}

export function PerformanceTab({ block, durationMs, rateNote }: Props) {
  const perf = block.performance
  if (!perf) {
    return (
      <p className="muted">
        Este registro foi salvo por uma versão anterior do app, sem dano e cura. Ele é recalculado quando o log
        correspondente é relido (ao abrir o app, se ainda for o log atual).
      </p>
    )
  }
  if (perf.length === 0) return <p className="muted">Nenhum dado de dano ou cura registrado.</p>

  const secs = Math.max(1, durationMs / 1000)
  return (
    <>
      <p className="muted small">
        {rateNote} Pets e guardiões contam para o dono; cura = efetiva (sem overheal) + escudos absorvidos.
      </p>
      <div className="perf-grid">
        <Ranking
          title="Dano causado"
          rateLabel="DPS"
          color="var(--perf-dmg)"
          rows={perf}
          value={(p) => p.damage}
          secs={secs}
        />
        <Ranking
          title="Cura"
          rateLabel="HPS"
          color="var(--perf-heal)"
          rows={perf}
          value={(p) => p.healing}
          secs={secs}
          extra={{
            label: 'Overheal',
            cell: (p) => (p.healing + p.overhealing > 0 ? formatPercent(p.overhealing / (p.healing + p.overhealing)) : '—')
          }}
        />
        <Ranking
          title="Dano recebido"
          rateLabel="DTPS"
          color="var(--perf-taken)"
          rows={perf}
          value={(p) => p.damageTaken}
          secs={secs}
        />
      </div>
    </>
  )
}

function Ranking({
  title,
  rateLabel,
  color,
  rows,
  value,
  secs,
  extra
}: {
  title: string
  rateLabel: string
  color: string
  rows: PlayerPerformance[]
  value: (p: PlayerPerformance) => number
  secs: number
  extra?: { label: string; cell: (p: PlayerPerformance) => string }
}) {
  const sorted = rows.filter((p) => value(p) > 0).sort((a, b) => value(b) - value(a))
  const total = sorted.reduce((s, p) => s + value(p), 0)
  const top = sorted[0] ? value(sorted[0]) : 1

  return (
    <section className="perf-card">
      <header className="perf-head">
        <h3>{title}</h3>
        <span className="muted small">
          Grupo: {formatNumber(total)} · {formatNumber(total / secs)} {rateLabel}
        </span>
      </header>
      {sorted.length === 0 ? (
        <p className="muted small">Nada registrado.</p>
      ) : (
        <table className="rtable perf-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Jogador</th>
              <th className="num">Total</th>
              <th className="num">{rateLabel}</th>
              <th className="num">%</th>
              {extra && <th className="num">{extra.label}</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((p, i) => (
              <tr key={p.guid}>
                <td className="muted">{i + 1}</td>
                <td className="perf-name">
                  <span className="perf-bar" style={{ width: `${(value(p) / top) * 100}%`, background: color }} />
                  <b>{p.name}</b>
                </td>
                <td className="num">{formatNumber(value(p))}</td>
                <td className="num">
                  <b>{formatNumber(value(p) / secs)}</b>
                </td>
                <td className="num">{formatPercent(value(p) / total)}</td>
                {extra && <td className="num muted">{extra.cell(p)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
