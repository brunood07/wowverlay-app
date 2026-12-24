import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { WidgetPosition } from '../../shared/types'

interface Props {
  position: WidgetPosition
  enabled: boolean
  onCommit: (pos: WidgetPosition) => void
  children: ReactNode
}

/** Widget posicionado em coordenadas absolutas; arrastável apenas no modo edição. */
export function Draggable({ position, enabled, onCommit, children }: Props) {
  const [dragPos, setDragPos] = useState<WidgetPosition | null>(null)
  const grab = useRef<{ dx: number; dy: number } | null>(null)
  const pos = dragPos ?? position

  function clamp(p: WidgetPosition): WidgetPosition {
    return {
      x: Math.max(0, Math.min(window.innerWidth - 60, Math.round(p.x))),
      y: Math.max(0, Math.min(window.innerHeight - 40, Math.round(p.y)))
    }
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!enabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
    setDragPos(pos)
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!grab.current) return
    setDragPos(clamp({ x: e.clientX - grab.current.dx, y: e.clientY - grab.current.dy }))
  }

  function onPointerUp() {
    if (!grab.current) return
    grab.current = null
    if (dragPos) onCommit(dragPos)
    setDragPos(null)
  }

  return (
    <div
      className={`widget ${enabled ? 'draggable' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {children}
    </div>
  )
}
