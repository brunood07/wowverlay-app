import { display, t, tn } from '../../../shared/i18n'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlayerBreakdown, PullReport, PullSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { difficultyName, formatHp, resultLabel } from '../pulls'
import { AttemptsTab } from './AttemptsTab'
import { CompareTab } from './CompareTab'
import { NoteField, useNotes } from './notes'
import { phaseOf, phaseThresholds } from '../../../shared/phases'
import { CastsTab } from './CastsTab'
import { DeathsTab } from './DeathsTab'
import { MechanicsTab } from './MechanicsTab'
import { PerformanceTab } from './PerformanceTab'
import { PlayersTab } from './PlayersTab'
import { PrepTab, prepIssues } from './PrepTab'
import { VerdictCard } from './VerdictCard'
import { ShareButton } from '../share/ShareDialog'
import { byDay, logTime, SideHeader, Tabs, Tile, useLatestSelection } from './Report'

type Tab = 'deaths' | 'performance' | 'mechanics' | 'casts' | 'prep' | 'players' | 'attempts' | 'compare'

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
  const pullIds = useMemo(() => pulls.map((p) => p.id), [pulls])
  const [selectedId, setSelectedId] = useLatestSelection(pullIds, !!focusId)
  const [report, setReport] = useState<PullReport | null>(null)
  const [breakdown, setBreakdown] = useState<PlayerBreakdown | null>(null)
  const [best, setBest] = useState<PullReport | null>(null)
  const [tab, setTab] = useState<Tab>('deaths')
  const notes = useNotes()

  useEffect(() => {
    void window.api.listPulls().then(setPulls)
    return window.api.onPullsChanged(setPulls)
  }, [])

  // Veio de um clique na sequência de uma run: abre aquele pull (até o próximo pull terminar)
  useEffect(() => {
    if (!focusId || !pulls.some((p) => p.id === focusId)) return
    setSelectedId(focusId)
    onFocused?.()
  }, [focusId, pulls])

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

  // Divisas das fases: pela tentativa que foi mais longe (o kill, ou o wipe com menos vida no chefe)
  const refId = useMemo(() => {
    const done = attempts.filter((p) => p.result !== 'inProgress')
    return (done.find((p) => p.result === 'kill') ?? [...done].filter((p) => p.bossHpPct !== null).sort((a, b) => a.bossHpPct! - b.bossHpPct!)[0])?.id ?? null
  }, [attempts])
  const [phaseRef, setPhaseRef] = useState<PullReport | null>(null)
  useEffect(() => {
    if (!refId) return setPhaseRef(null)
    if (refId === report?.id) return setPhaseRef(report)
    let alive = true
    void window.api.getPull(refId).then((r) => alive && setPhaseRef(r))
    return () => {
      alive = false
    }
  }, [refId, report?.id])
  const thresholds = useMemo(
    () => (phaseRef?.timeline ? phaseThresholds(phaseRef.timeline.bossHp, phaseRef.durationMs) : []),
    [phaseRef?.id, phaseRef?.durationMs]
  )

  const days = useMemo(() => byDay(pulls).map((d) => ({ label: d.label, groups: groupByEncounter(d.items) })), [pulls])

  const select = setSelectedId

  return (
    <div className="report">
      <aside className="report-side">
        <SideHeader switcher={switcher} />
        <div className="side-list">
          {pulls.length === 0 && (
            <p className="muted small side-empty">
              {t('boss.empty')}
            </p>
          )}
          {days.map((d) => (
            <section key={d.label} className="side-day">
              <h2 className="side-day-title">{d.label}</h2>
              {d.groups.map((g) => (
                <div key={g.key} className="side-group">
                  <div className="side-group-title">
                    <span className="sg-name" title={g.name}>
                      {display(g.name)}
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
                        <span className="sr-n">
                          #{p.attempt}
                          {notes[p.id] && (
                            <span className="sr-note" title={notes[p.id]} aria-label={t('notes.has')}>
                              ✎
                            </span>
                          )}
                        </span>
                        <span className={`sr-res ${res.cls}`}>
                          {res.text}
                          {p.result === 'wipe' && p.bossHpPct !== null && <b> {formatHp(p.bossHpPct)}</b>}
                        </span>
                        <span className="sr-meta">
                          {formatDuration(p.durationMs)}
                          {p.deathCount > 0 && (
                            <span className="sr-deaths">
                              {' '}
                              · {tn('discord.deathsCount', p.deathCount)}
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </section>
          ))}
        </div>
      </aside>

      <main className="report-main">
        {!report ? (
          <div className="report-empty muted">{t('boss.select')}</div>
        ) : (
          <>
            <PullHeader report={report} note={notes[report.id] ?? ''} thresholds={thresholds} />
            <VerdictCard report={report} attempts={attempts} best={best} />
            <Tabs
              active={tab}
              onChange={setTab}
              tabs={[
                { id: 'deaths', label: t('report.tabs.deaths'), count: report.deathCount },
                { id: 'performance', label: t('report.tabs.performance') },
                { id: 'mechanics', label: t('report.tabs.mechanics') },
                { id: 'casts', label: t('report.tabs.casts'), count: report.missedInterrupts, bad: true },
                { id: 'prep', label: t('report.tabs.prep'), count: prepIssues(report.combatants), bad: true },
                { id: 'players', label: t('report.tabs.players') },
                { id: 'attempts', label: t('report.tabs.attempts') },
                { id: 'compare', label: t('report.tabs.compare') }
              ]}
            />
            <div className="tab-body">
              {tab === 'deaths' && <DeathsTab block={report} />}
              {tab === 'performance' && (
                <PerformanceTab block={report} durationMs={report.durationMs} rateNote={t('boss.rateNote')} />
              )}
              {tab === 'mechanics' && <MechanicsTab block={report} />}
              {tab === 'casts' && <CastsTab block={report} />}
              {tab === 'prep' && <PrepTab combatants={report.combatants} />}
              {tab === 'players' && <PlayersTab breakdown={breakdown} scope="boss" />}
              {tab === 'compare' && <CompareTab report={report} attempts={attempts} />}
              {tab === 'attempts' && (
                <AttemptsTab
                  thresholds={thresholds}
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

function PullHeader({ report, note, thresholds }: { report: PullReport; note: string; thresholds: number[] }) {
  const phase = report.result === 'wipe' && report.bossHpPct !== null && thresholds.length ? phaseOf(report.bossHpPct, thresholds) : null
  const res = resultLabel(report)
  return (
    <header className="pull-header">
      <div className="ph-top">
        <div className="ph-title">
          <h2>
            {display(report.encounterName)} <span className="muted">#{report.attempt}</span>
          </h2>
          <p className="muted small">
            {difficultyName(report.difficultyId)} · {tn('report.players', report.players.length)} · {logTime(report.startedAt)}
          </p>
        </div>
        {report.result !== 'inProgress' && <ShareButton target={{ kind: 'pull', id: report.id }} />}
      </div>
      <NoteField pullId={report.id} note={note} />
      <div className="stat-tiles">
        <Tile label={t('report.col.result')} value={<span className={`badge big ${res.cls}`}>{res.text}</span>} />
        <Tile label={t('report.col.duration')} value={formatDuration(report.durationMs)} />
        {report.result !== 'kill' && (
          <Tile label={t('report.col.bossHp')} value={formatHp(report.bossHpPct)} hint={report.bossName ?? undefined} />
        )}
        {phase && (
          <Tile
            label={t('phases.tile')}
            value={phase.inIntermission ? t('phases.intermission', { n: phase.phase }) : t('phases.phase', { n: phase.phase })}
            hint={t('phases.hint')}
          />
        )}
        <Tile label={t('report.col.deaths')} value={String(report.deathCount)} />
        <Tile label={t('report.col.missedKicks')} value={String(report.missedInterrupts)} bad={report.missedInterrupts > 0} />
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
