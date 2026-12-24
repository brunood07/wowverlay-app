import { useEffect, useState } from 'react'
import type { AppConfig, CombatSnapshot, LogStatus, PullSummary, WidgetId } from '../../shared/types'
import { PullSummaryWidget } from './widgets/PullSummaryWidget'
import { WIDGET_IDS } from '../../shared/types'
import { WIDGET_META } from '../../shared/widgets'
import { Draggable } from './Draggable'
import { DeathsWidget } from './widgets/DeathsWidget'
import { EventsWidget } from './widgets/EventsWidget'
import { MeterWidget, type MeterId } from './widgets/MeterWidget'
import { SpellsWidget } from './widgets/SpellsWidget'

/** Sem crescimento do arquivo por esse tempo, avisa que o /combatlog pode estar desligado. */
const STALE_LOG_MS = 3 * 60 * 1000

export function Overlay() {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [snapshot, setSnapshot] = useState<CombatSnapshot | null>(null)
  const [status, setStatus] = useState<LogStatus | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [pulls, setPulls] = useState<PullSummary[]>([])

  useEffect(() => {
    void window.api.getConfig().then(setConfig)
    void window.api.listPulls().then(setPulls)
    const offs = [
      window.api.onPullsChanged(setPulls),
      window.api.onConfigChanged(setConfig),
      window.api.onSnapshot(setSnapshot),
      window.api.onLogStatus(setStatus),
      window.api.onEditMode(setEditMode)
    ]
    return () => offs.forEach((off) => off())
  }, [])

  if (!config) return null

  function move(id: WidgetId, x: number, y: number) {
    // Atualiza localmente na hora (sem "pulo") e persiste no processo principal.
    setConfig((c) => (c ? { ...c, widgets: { ...c.widgets, [id]: { ...c.widgets[id], x, y } } } : c))
    void window.api.updateConfig({ widgets: { [id]: { x, y } } })
  }

  function renderWidget(id: WidgetId) {
    const cfg = config!.widgets[id]
    switch (WIDGET_META[id].kind) {
      case 'meter':
        return <MeterWidget id={id as MeterId} cfg={cfg} snapshot={snapshot} status={status} />
      case 'deaths':
        return <DeathsWidget cfg={cfg} snapshot={snapshot} status={status} />
      case 'spells':
        return <SpellsWidget cfg={cfg} snapshot={snapshot} status={status} />
      case 'events':
        return <EventsWidget cfg={cfg} snapshot={snapshot} status={status} />
      case 'pull':
        return <PullSummaryWidget pulls={pulls} />
    }
  }

  const { scale, opacity } = config.appearance
  const visible = WIDGET_IDS.filter((id) => config.widgets[id].enabled)
  const staleMs = status?.fileUpdatedAt ? Date.now() - status.fileUpdatedAt : null

  return (
    <div className={`overlay ${editMode ? 'editing' : ''}`}>
      {!editMode && status && (!status.file || (staleMs !== null && staleMs > STALE_LOG_MS)) && (
        <div className="stale-banner" style={{ opacity }}>
          {!status.file
            ? 'Nenhum combat log encontrado.'
            : `O combat log não é atualizado há ${Math.floor(staleMs! / 60000)} min.`}{' '}
          Se estiver jogando, digite <code>/combatlog</code> (o WoW desliga ao relogar/reload). O addon das
          Configurações faz isso automaticamente.
        </div>
      )}
      {editMode && (
        <div className="edit-banner">
          Modo edição: arraste os widgets. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd> ou
          <button onClick={() => void window.api.toggleEditMode()}>Concluir</button>
        </div>
      )}

      {visible.map((id) => (
        <Draggable
          key={id}
          position={config.widgets[id]}
          enabled={editMode}
          onCommit={(pos) => move(id, pos.x, pos.y)}
        >
          <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', opacity }}>
            {renderWidget(id)}
          </div>
        </Draggable>
      ))}
    </div>
  )
}
