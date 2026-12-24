import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlayerBreakdown, PullReport, PullSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { difficultyName, formatHp, resultLabel } from '../pulls'
import { AttemptsTab } from './AttemptsTab'
import { CastsTab } from './CastsTab'
import { DeathsTab } from './DeathsTab'
import { MechanicsTab } from './MechanicsTab'
import { PerformanceTab } from './PerformanceTab'
import { PlayersTab } from './PlayersTab'
import { PrepTab, prepIssues } from './PrepTab'
import { VerdictCard } from './VerdictCard'
import { byDay, logTime, SideHeader, Tabs, Tile } from './Report'

type Tab = 'deaths' | 'performance' | 'mechanics' | 'casts' | 'prep' | 'players' | 'attempts'

export function BossView({
  switcher,
  focusId,
  onFocused
}: {
  switcher: ReactNode
  /** Pull a selecionar ao abrir (vindo da sequência de uma run/raide) */
  focusId?: string | null
  onFocused?: () => void
}) {
  const [pulls, setPulls] = useState<PullSummary[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [follow, setFollow] = useState(true)
  const [report, setReport] = useState<PullReport | null>(null)
  const [breakdown, setBreakdown] = useState<PlayerBreakdown | null>(null)
  const [best, setBest] = useState<PullReport | null>(null)
  const [tab, setTab] = useState<Tab>('deaths')

  useEffect(() => {
    void window.api.listPulls().then(setPulls)
    return window.api.onPullsChanged(setPulls)
  }, [])

  // Veio de um clique na sequência de uma run: abre aquele pull e para de seguir o mais recente
  useEffect(() => {
    if (!focusId || !pulls.some((p) => p.id === focusId)) return
    setFollow(false)
    setSelectedId(focusId)
    onFocused?.()
  }, [focusId, pulls])

  // "Seguir último pull": seleciona automaticamente o mais recente
  useEffect(() => {
    if (pulls.length === 0 || focusId) return
    if (follow || !selectedId || !pulls.some((p) => p.id === selectedId)) setSelectedId(pulls[0].id)
  }, [pulls, follow, selectedId])

  // Recarrega o detalhe quando a seleção ou a lista muda (pull em andamento evolui)
  useEffect(() => {
    if (!selectedId) return setReport(null)
    let alive = true
    void window.api.getPull(selectedId).then((r) => alive && setReport(r))
    return () => {
      alive = false
    }
  }, [selectedId, pulls])

  // Visão por jogador: todas as tentativas do chefe selecionado
  useEffect(() => {
    if (!report || tab !== 'players') return
    let alive = true
    setBreakdown(null)
    void window.api.getBossBreakdown(report.encounterId, report.difficultyId).then((b) => alive && setBreakdown(b))
    return () => {
      alive = false
    }
  }, [report?.encounterId, report?.difficultyId, tab, pulls])

  const attempts = useMemo(
    () => (report ? pulls.filter((p) => p.encounterId === report.encounterId && p.difficultyId === report.difficultyId) : []),
    [pulls, report?.encounterId, report?.difficultyId]
  )
  // Melhor tentativa (menor vida do chefe), para comparar a curva na linha do tempo
  const bestId = useMemo(() => {
    const wipes = attempts.filter((p) => p.id !== report?.id && p.result === 'wipe' && p.bossHpPct !== null)
    return wipes.sort((a, b) => a.bossHpPct! - b.bossHpPct!)[0]?.id ?? null
  }, [attempts, report?.id])
  useEffect(() => {
    if (!bestId || report?.result === 'kill') return setBest(null)
    let alive = true
    void window.api.getPull(bestId).then((r) => alive && setBest(r))
    return () => {
      alive = false
    }
  }, [bestId, report?.result])

  const days = useMemo(() => byDay(pulls).map((d) => ({ label: d.label, groups: groupByEncounter(d.items) })), [pulls])

  function select(id: string) {
    setSelectedId(id)
    setFollow(id === pulls[0]?.id)
  }

  return (
    <div className="report">
      <aside className="report-side">
        <SideHeader switcher={switcher} follow={follow} onFollow={setFollow} />
        <div className="side-list">
          {pulls.length === 0 && (
            <p className="muted small side-empty">
              Nenhum pull de chefe registrado ainda. Os pulls aparecem aqui quando o encontro termina (o WoW grava o log
              ao fim do combate).
            </p>
          )}
          {days.map((d) => (
            <section key={d.label} className="side-day">
              <h2 className="side-day-title">{d.label}</h2>
              {d.groups.map((g) =>
                g.pulls.length === 1 ? (
                  <SingleRow key={g.key} p={g.pulls[0]} active={g.pulls[0].id === selectedId} onClick={select} />
                ) : (
                <div key={g.key} className="side-group">
                  <div className="side-group-title">
                    <span className="sg-name" title={g.name}>
                      {g.name}
                    </span>
                    <span className="sg-meta">{difficultyName(g.difficultyId)}</span>
                  </div>
                  {g.pulls.map((p) => {
                    const res = resultLabel(p)
                    return (
                      <button
                        key={p.id}
                        className={`side-row ${p.id === selectedId ? 'active' : ''}`}
                        onClick={() => select(p.id)}
                      >
                        <span className="sr-n">#{p.attempt}</span>
                        <span className={`sr-res ${res.cls}`}>
                          {res.text}
                          {p.result === 'wipe' && p.bossHpPct !== null && <b> {formatHp(p.bossHpPct)}</b>}
                        </span>
                        <span className="sr-meta">
                          {formatDuration(p.durationMs)}
                          {p.deathCount > 0 && (
                            <span className="sr-deaths">
                              {' '}
                              · {p.deathCount} {p.deathCount === 1 ? 'morte' : 'mortes'}
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
                )
              )}
            </section>
          ))}
        </div>
      </aside>

      <main className="report-main">
        {!report ? (
          <div className="report-empty muted">Selecione um pull à esquerda.</div>
        ) : (
          <>
            <PullHeader report={report} />
            <VerdictCard report={report} attempts={attempts} best={best} />
            <Tabs
              active={tab}
              onChange={setTab}
              tabs={[
                { id: 'deaths', label: 'Mortes', count: report.deathCount },
                { id: 'performance', label: 'Dano e cura' },
                { id: 'mechanics', label: 'Mecânicas' },
                { id: 'casts', label: 'Casts', count: report.missedInterrupts, bad: true },
                { id: 'prep', label: 'Preparação', count: prepIssues(report.combatants), bad: true },
                { id: 'players', label: 'Jogadores' },
                { id: 'attempts', label: 'Tentativas' }
              ]}
            />
            <div className="tab-body">
              {tab === 'deaths' && <DeathsTab block={report} />}
              {tab === 'performance' && (
                <PerformanceTab block={report} durationMs={report.durationMs} rateNote="DPS/HPS pela duração do pull." />
              )}
              {tab === 'mechanics' && <MechanicsTab block={report} />}
              {tab === 'casts' && <CastsTab block={report} />}
              {tab === 'prep' && <PrepTab combatants={report.combatants} />}
              {tab === 'players' && <PlayersTab breakdown={breakdown} scope="boss" />}
              {tab === 'attempts' && (
                <AttemptsTab
                  pulls={attempts}
                  selectedId={report.id}
                  onSelect={select}
                />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

/** Chefe com uma única tentativa: nome e resultado numa linha só. */
function SingleRow({ p, active, onClick }: { p: PullSummary; active: boolean; onClick: (id: string) => void }) {
  const res = resultLabel(p)
  return (
    <button className={`side-row single ${active ? 'active' : ''}`} onClick={() => onClick(p.id)} title={`${p.encounterName} · ${difficultyName(p.difficultyId)}`}>
      <span className="sg-name">{p.encounterName}</span>
      <span className={`sr-res ${res.cls}`}>
        {res.text}
        {p.result === 'wipe' && p.bossHpPct !== null && <b> {formatHp(p.bossHpPct)}</b>}
      </span>
      <span className="sr-meta">
        {formatDuration(p.durationMs)}
        {p.deathCount > 0 && <span className="sr-deaths"> · {p.deathCount}</span>}
      </span>
    </button>
  )
}

function PullHeader({ report }: { report: PullReport }) {
  const res = resultLabel(report)
  return (
    <header className="pull-header">
      <div>
        <h2>
          {report.encounterName} <span className="muted">#{report.attempt}</span>
        </h2>
        <p className="muted small">
          {difficultyName(report.difficultyId)} · {report.players.length} jogadores · {logTime(report.startedAt)}
        </p>
      </div>
      <div className="stat-tiles">
        <Tile label="Resultado" value={<span className={`badge big ${res.cls}`}>{res.text}</span>} />
        <Tile label="Duração" value={formatDuration(report.durationMs)} />
        {report.result !== 'kill' && (
          <Tile label="Vida do chefe" value={formatHp(report.bossHpPct)} hint={report.bossName ?? undefined} />
        )}
        <Tile label="Mortes" value={String(report.deathCount)} />
        <Tile label="Kicks perdidos" value={String(report.missedInterrupts)} bad={report.missedInterrupts > 0} />
      </div>
    </header>
  )
}

interface Group {
  key: string
  name: string
  difficultyId: number
  pulls: PullSummary[]
}

/** Agrupa por chefe+dificuldade mantendo a ordem do pull mais recente. */
function groupByEncounter(pulls: PullSummary[]): Group[] {
  const map = new Map<string, Group>()
  for (const p of pulls) {
    const key = `${p.encounterId}-${p.difficultyId}`
    let g = map.get(key)
    if (!g) {
      g = { key, name: p.encounterName, difficultyId: p.difficultyId, pulls: [] }
      map.set(key, g)
    }
    g.pulls.push(p)
  }
  return [...map.values()]
}
