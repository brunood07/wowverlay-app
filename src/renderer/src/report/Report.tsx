import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Brand } from '../Brand'
import { BossView } from './BossView'
import { RunView } from './RunView'

export type Mode = 'bosses' | 'dungeons' | 'raids'

const MODES: { id: Mode; label: string }[] = [
  { id: 'bosses', label: 'Chefes' },
  { id: 'dungeons', label: 'Dungeons' },
  { id: 'raids', label: 'Raides' }
]

/** Janela de relatório: pulls de chefe, runs de dungeon e noites de raide. */
export function Report() {
  const [mode, setMode] = useState<Mode>('bosses')
  /** Pull a abrir em "Chefes" quando vem de um clique na sequência de uma run/raide */
  const [focusPull, setFocusPull] = useState<string | null>(null)
  const switcher = <ModeSwitch mode={mode} onChange={setMode} />

  function openPull(id: string) {
    setFocusPull(id)
    setMode('bosses')
  }

  if (mode === 'bosses') return <BossView switcher={switcher} focusId={focusPull} onFocused={() => setFocusPull(null)} />
  return <RunView key={mode} switcher={switcher} kind={mode === 'raids' ? 'raid' : 'dungeon'} onOpenPull={openPull} />
}

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className="mode-switch" role="tablist">
      {MODES.map((m) => (
        <button key={m.id} className={mode === m.id ? 'active' : ''} onClick={() => onChange(m.id)}>
          {m.label}
        </button>
      ))}
    </div>
  )
}

export function Tile({ label, value, hint, bad }: { label: string; value: ReactNode; hint?: string; bad?: boolean }) {
  return (
    <div className={`tile ${bad ? 'bad' : ''}`} title={hint}>
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange
}: {
  tabs: { id: T; label: string; count?: number; bad?: boolean }[]
  active: T
  onChange: (t: T) => void
}) {
  return (
    <nav className="tabs">
      {tabs.map((t) => (
        <button key={t.id} className={`tab ${active === t.id ? 'active' : ''}`} onClick={() => onChange(t.id)}>
          {t.label}
          {!!t.count && <span className={`tab-count ${t.bad ? 'bad' : ''}`}>{t.count}</span>}
        </button>
      ))}
    </nav>
  )
}

/** Hora do log (hora local gravada como UTC) para exibição. */
export function logTime(t: number): string {
  return new Date(t).toLocaleString('pt-BR', { timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short' })
}

/** Topo da barra lateral: marca e seletor Chefes/Dungeons/Raides. */
export function SideHeader({ switcher }: { switcher: ReactNode }) {
  return (
    <div className="side-top">
      <Brand subtitle="Relatório" />
      {switcher}
    </div>
  )
}

/**
 * Seleção da lista lateral: começa no item mais recente e pula para o novo sempre que um aparece
 * (pull ou run que acabou de terminar). Um clique num item antigo vale até o próximo chegar.
 * @param hold não mexe na seleção agora (ex.: abrindo um pull vindo de outra tela)
 */
export function useLatestSelection(ids: string[], hold = false): [string | null, (id: string) => void] {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const seenLatest = useRef<string | undefined>(undefined)
  const latest = ids[0]
  useEffect(() => {
    if (!latest) return
    const isNew = latest !== seenLatest.current
    seenLatest.current = latest
    if (hold) return
    if (isNew || !selectedId || !ids.includes(selectedId)) setSelectedId(latest)
  }, [latest, ids, selectedId, hold])
  return [selectedId, setSelectedId]
}

/** "Hoje", "Ontem" ou "ter., 23/12" a partir do tempo do log. */
export function dayLabel(t: number): string {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const day = Math.floor(t / 86400000) * 86400000
  if (day === today) return 'Hoje'
  if (day === today - 86400000) return 'Ontem'
  return new Date(t).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit' })
}

/** Agrupa itens (já em ordem, mais recentes primeiro) por dia. */
export function byDay<T extends { startedAt: number }>(items: T[]): { label: string; items: T[] }[] {
  const out: { label: string; items: T[] }[] = []
  for (const it of items) {
    const label = dayLabel(it.startedAt)
    const last = out[out.length - 1]
    if (last && last.label === label) last.items.push(it)
    else out.push({ label, items: [it] })
  }
  return out
}
