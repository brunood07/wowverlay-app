import type { CombatSnapshot, LogStatus, WidgetConfig } from '../../../shared/types'
import { formatAgo, formatDuration, formatNumber } from '../format'
import { EmptyState, Panel } from './Panel'

interface Props {
  cfg: WidgetConfig
  snapshot: CombatSnapshot | null
  status: LogStatus | null
}

/** Mortes da sessão inteira (não só do combate atual), mais recentes primeiro. */
export function DeathsWidget({ cfg, snapshot, status }: Props) {
  const deaths = (snapshot?.recentDeaths ?? []).filter((d) => !cfg.onlyMe || d.isMe).slice(0, cfg.maxRows)

  return (
    <Panel title="Mortes" snapshot={snapshot} width={290}>
      {deaths.length === 0 ? (
        <EmptyState status={status} fallback="Nenhuma morte nesta sessão." />
      ) : (
        <ul className="deaths">
          {deaths.map((d) => (
            <li key={`${d.guid}-${d.agoMs}-${d.offsetMs}`} className={d.isMe ? 'me' : ''}>
              <span className="death-time">{formatAgo(d.agoMs)}</span>
              <span className="death-name">{d.name}</span>
              {d.amount > 0 && <span className="death-amount">{formatNumber(d.amount)}</span>}
              <span className="death-cause">
                {d.ability}
                {d.source && d.source !== 'Ambiente' ? ` · ${d.source}` : ''}
              </span>
              <span className="death-where">
                {d.segmentName} · {formatDuration(d.offsetMs)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
