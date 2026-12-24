import { display, t } from '../../../shared/i18n'
import type { CombatSnapshot, LogStatus, WidgetConfig } from '../../../shared/types'
import { FIGHT_EVENT_LABEL, WIDGET_META } from '../../../shared/widgets'
import { formatDuration } from '../format'
import { EmptyState, Panel } from './Panel'

interface Props {
  cfg: WidgetConfig
  snapshot: CombatSnapshot | null
  status: LogStatus | null
}

export function EventsWidget({ cfg, snapshot, status }: Props) {
  const all = (snapshot?.events ?? []).filter((e) => cfg.categories[e.kind] && (!cfg.onlyMe || e.isMe))

  // O pull fica sempre fixo no topo; o restante mostra os eventos mais recentes.
  const pull = all.find((e) => e.kind === 'pull')
  const rest = all.filter((e) => e !== pull)
  const room = Math.max(0, cfg.maxRows - (pull ? 1 : 0))
  const shown = [...(pull ? [pull] : []), ...(room > 0 ? rest.slice(-room) : [])]

  return (
    <Panel title={WIDGET_META.fightEvents.label} snapshot={snapshot} width={300}>
      {shown.length === 0 ? (
        <EmptyState status={status} fallback={snapshot?.segment ? t('overlay.noEvents') : t('overlay.waitingCombat')} />
      ) : (
        <ul className="events">
          {shown.map((e, i) => (
            <li key={`${e.kind}-${e.offsetMs}-${i}`} className={`ev-${e.kind} ${e.isMe ? 'me' : ''}`}>
              <span className="ev-time">{e.offsetMs < 0 ? t('overlay.pre') : formatDuration(e.offsetMs)}</span>
              <span className="ev-tag">{FIGHT_EVENT_LABEL[e.kind].tag}</span>
              <span className="ev-name">{display(e.name)}</span>
              <span className="ev-detail" title={e.ability}>
                {e.ability}
                {e.target ? ` → ${display(e.target)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
