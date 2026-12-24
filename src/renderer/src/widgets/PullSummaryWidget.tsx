import type { PullSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { difficultyName, formatHp, resultLabel } from '../pulls'

/** Resumo compacto do último pull de chefe (detalhes no Relatório de pulls). */
export function PullSummaryWidget({ pulls }: { pulls: PullSummary[] }) {
  const p = pulls[0]
  if (!p) {
    return (
      <div className="panel" style={{ width: 300 }}>
        <div className="panel-header">
          <span className="panel-title">Resumo do pull</span>
        </div>
        <div className="panel-empty">Aguardando um pull de chefe…</div>
      </div>
    )
  }

  const res = resultLabel(p)
  // Melhor tentativa do mesmo chefe/dificuldade (menor % de vida)
  const same = pulls.filter((x) => x.encounterId === p.encounterId && x.difficultyId === p.difficultyId && x.result !== 'inProgress')
  const best = same.reduce<number | null>((m, x) => (x.bossHpPct === null ? m : m === null ? x.bossHpPct : Math.min(m, x.bossHpPct)), null)

  return (
    <div className="panel pull-summary" style={{ width: 320 }}>
      <div className="panel-header">
        <span className="panel-title" title={p.encounterName}>
          {p.encounterName}
        </span>
        <span className="panel-seg">
          #{p.attempt} · {difficultyName(p.difficultyId)}
        </span>
        <span className={`badge ${res.cls}`}>{res.text}</span>
        <span className="panel-time">{formatDuration(p.durationMs)}</span>
      </div>
      {p.result === 'inProgress' ? (
        <div className="panel-empty">O WoW grava o log ao fim do combate: o resumo aparece quando o pull acabar.</div>
      ) : (
        <dl className="ps-grid">
          {p.result === 'wipe' && (
            <>
              <dt>Chefe</dt>
              <dd>
                <b>{formatHp(p.bossHpPct)}</b>
                {best !== null && same.length > 1 && <span className="muted"> · melhor {formatHp(best)}</span>}
              </dd>
            </>
          )}
          <dt>1ª morte</dt>
          <dd>
            {p.firstDeath ? (
              <>
                <b>{p.firstDeath.name}</b> · {p.firstDeath.ability}{' '}
                <span className="muted">({formatDuration(p.firstDeath.offsetMs)})</span>
              </>
            ) : (
              <span className="muted">ninguém morreu</span>
            )}
          </dd>
          <dt>Mortes</dt>
          <dd>{p.deathCount}</dd>
          {p.topMechanic && (
            <>
              <dt>Mecânica</dt>
              <dd>
                {p.topMechanic.ability} <span className="muted">({p.topMechanic.players} jogadores)</span>
              </dd>
            </>
          )}
          <dt>Kicks perdidos</dt>
          <dd className={p.missedInterrupts > 0 ? 'ps-bad' : ''}>{p.missedInterrupts}</dd>
        </dl>
      )}
    </div>
  )
}
