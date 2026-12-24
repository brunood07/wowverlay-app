import { display, t } from '../../../shared/i18n'
import type { CSSProperties, ReactNode } from 'react'
import type { CombatSnapshot, LogStatus } from '../../../shared/types'
import { formatDuration } from '../format'

interface PanelProps {
  title: string
  snapshot: CombatSnapshot | null
  width: number
  footer?: ReactNode
  children: ReactNode
}

/** Moldura comum dos widgets: título, segmento atual, estado e duração. */
export function Panel({ title, snapshot, width, footer, children }: PanelProps) {
  const seg = snapshot?.segment
  let badge: { text: string; cls: string } | null = null
  if (seg?.active) badge = { text: t('overlay.live'), cls: 'live' }
  else if (seg?.result === 'kill') badge = { text: t('overlay.victory'), cls: 'kill' }
  else if (seg?.result === 'wipe') badge = { text: t('overlay.wipe'), cls: 'wipe' }

  return (
    <div className="panel" style={{ width }}>
      <div className="panel-header">
        <span className="panel-title">{title}</span>
        <span className="panel-seg" title={seg?.name}>
          {seg?.name && display(seg.name)}
        </span>
        {badge && <span className={`badge ${badge.cls}`}>{badge.text}</span>}
        {seg && <span className="panel-time">{formatDuration(seg.durationMs)}</span>}
      </div>
      {children}
      {footer && <div className="panel-footer">{footer}</div>}
    </div>
  )
}

export function EmptyState({ status, fallback }: { status: LogStatus | null; fallback: string }) {
  let msg = fallback
  if (!status) msg = t('overlay.starting')
  else if (status.error) msg = t('overlay.readError', { error: status.error })
  else if (!status.file) msg = t('overlay.noLog')
  return <div className="panel-empty">{msg}</div>
}

export interface StatRow {
  key: string
  label: string
  isMe: boolean
  barValue: number
  cells: string[]
}

export const CELL_WIDTH = 54

/** Tabela com barra proporcional ao fundo de cada linha. */
export function StatTable({
  headers,
  rows,
  barMax,
  color
}: {
  headers: string[]
  rows: StatRow[]
  barMax: number
  color: string
}) {
  const grid = { gridTemplateColumns: `18px minmax(0, 1fr) repeat(${headers.length}, ${CELL_WIDTH}px)` }
  return (
    <div className="stat-table" style={{ '--bar-color': color } as CSSProperties}>
      {headers.length > 0 && (
        <div className="stat-row head" style={grid}>
          <span />
          <span />
          {headers.map((h) => (
            <span key={h} className="cell">
              {h}
            </span>
          ))}
        </div>
      )}
      {rows.map((r, i) => (
        <div key={r.key} className={`stat-row ${r.isMe ? 'me' : ''}`} style={grid}>
          <div className="bar" style={{ width: `${Math.min(100, (r.barValue / (barMax || 1)) * 100)}%` }} />
          <span className="rank">{i + 1}</span>
          <span className="name" title={r.label}>
            {r.label}
          </span>
          {r.cells.map((c, j) => (
            <span key={j} className="cell">
              {c}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Largura do painel conforme o número de colunas visíveis. */
export function panelWidth(columns: number): number {
  return Math.max(230, 160 + columns * CELL_WIDTH)
}
