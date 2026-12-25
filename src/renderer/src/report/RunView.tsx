import { display, t, tn } from '../../../shared/i18n'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { aggregatePlayers } from '../../../shared/aggregate'
import type { PlayerBreakdown, PullReport, RunKind, RunReport, RunResult, RunSummary } from '../../../shared/types'
import { formatDuration } from '../format'
import { difficultyName } from '../pulls'
import { CastsTab } from './CastsTab'
import { DeathsTab } from './DeathsTab'
import { MechanicsTab } from './MechanicsTab'
import { PerformanceTab } from './PerformanceTab'
import { PlayersTab } from './PlayersTab'
import { byDay, logTime, SideHeader, Tabs, Tile, useLatestSelection } from './Report'
import { SequenceTab } from './SequenceTab'
import { PaceTab } from './PaceTab'
import { ShareButton } from '../share/ShareDialog'

type Tab = 'pace' | 'sequence' | 'players' | 'performance' | 'deaths' | 'mechanics' | 'casts'

const RESULT_CLS: Record<RunResult, string> = { inProgress: 'live', finished: 'neutral', completed: 'kill', failed: 'wipe' }
const resultOf = (r: RunSummary) =>
  r.outside
    ? { text: t('run.result.outside'), cls: 'neutral' }
    : { text: t(`run.result.${r.result}`), cls: RESULT_CLS[r.result] }
const kindOf = (r: RunSummary): RunKind => r.kind ?? 'dungeon'

const TEXT: Record<RunKind, { tabs: Tab[] }> = {
  dungeon: {
    tabs: ['pace', 'players', 'performance', 'deaths', 'mechanics', 'casts', 'sequence']
  },
  raid: {
    tabs: ['sequence', 'players', 'performance', 'deaths', 'mechanics', 'casts']
  }
}

export function RunView({
  switcher,
  kind,
  onOpenPull
}: {
  switcher: ReactNode
  kind: RunKind
  onOpenPull: (pullId: string) => void
}) {
  const [all, setAll] = useState<RunSummary[]>([])
  const [run, setRun] = useState<RunReport | null>(null)
  const [tab, setTab] = useState<Tab>(TEXT[kind].tabs[0])
  const [raidBreakdown, setRaidBreakdown] = useState<PlayerBreakdown | null>(null)
  const runs = useMemo(() => all.filter((r) => kindOf(r) === kind), [all, kind])
  const runIds = useMemo(() => runs.map((r) => r.id), [runs])
  const [selectedId, select] = useLatestSelection(runIds)

  useEffect(() => {
    void window.api.listRuns().then(setAll)
    return window.api.onRunsChanged(setAll)
  }, [])

  useEffect(() => {
    if (!selectedId) return setRun(null)
    let alive = true
    void window.api.getRun(selectedId).then((r) => alive && setRun(r))
    return () => {
      alive = false
    }
  }, [selectedId, all])

  // Raide: soma os pulls de chefe da noite (comparar pull a pull permite separar o dano de raide toda)
  useEffect(() => {
    if (kind !== 'raid' || !run || tab !== 'players') return
    let alive = true
    setRaidBreakdown(null)
    void Promise.all(run.bosses.map((b) => window.api.getPull(b.pullId))).then((reports) => {
      if (!alive) return
      const blocks = reports.filter((r): r is PullReport => r !== null)
      setRaidBreakdown(aggregatePlayers(blocks.length ? blocks : [run], { excludeRaidWide: blocks.length > 0 }))
    })
    return () => {
      alive = false
    }
  }, [kind, run, tab])

  // Dungeon: a run inteira como um bloco (só o corpo a corpo sai da conta)
  const dungeonBreakdown = useMemo(
    () => (kind === 'dungeon' && run ? aggregatePlayers([run], { excludeRaidWide: false }) : null),
    [kind, run]
  )


  const labels: Record<Tab, string> = {
    pace: t('pace.tab'),
    sequence: kind === 'raid' ? t('run.tabs.sequenceRaid') : t('run.tabs.sequenceDungeon'),
    players: t('report.tabs.players'),
    performance: t('report.tabs.performance'),
    deaths: t('report.tabs.deaths'),
    mechanics: t('report.tabs.mechanics'),
    casts: t('report.tabs.casts')
  }

  return (
    <div className="report">
      <aside className="report-side">
        <SideHeader switcher={switcher} />
        <div className="side-list">
          {runs.length === 0 && <p className="muted small side-empty">{t(`run.empty.${kind}`)}</p>}
          {byDay(runs).map((d) => (
            <section key={d.label} className="side-day">
              <h2 className="side-day-title">{d.label}</h2>
              {d.items.map((r) => {
                const res = resultOf(r)
                return (
                  <button key={r.id} className={`side-run ${r.id === selectedId ? 'active' : ''}`} onClick={() => select(r.id)}>
                    <span className="srun-name" title={r.name}>
                      {display(r.name)}
                      {r.keyLevel ? <span className="srun-key"> +{r.keyLevel}</span> : null}
                    </span>
                    <span className={`sr-res ${res.cls}`}>{res.text}</span>
                    <span className="srun-meta">
                      {difficultyName(r.difficultyId)} · {formatDuration(r.durationMs)} ·{' '}
                      {kind === 'raid'
                        ? t('run.killsInPulls', { kills: tn('discord.kills', r.bossesKilled), pulls: r.bossPulls })
                        : t('run.bossesShort', { k: r.bossesKilled, n: r.bossPulls })}
                      {r.deathCount > 0 && ` · ${tn('discord.deathsCount', r.deathCount)}`}
                    </span>
                  </button>
                )
              })}
            </section>
          ))}
        </div>
      </aside>

      <main className="report-main">
        {!run ? (
          <div className="report-empty muted">{t(`run.select.${kind}`)}</div>
        ) : (
          <>
            <RunHeader run={run} kind={kind} />
            <Tabs
              active={tab}
              onChange={setTab}
              tabs={TEXT[kind].tabs.map((id) => ({
                id,
                label: labels[id],
                count: id === 'deaths' ? run.deathCount : id === 'sequence' ? run.bossPulls : undefined
              }))}
            />
            <div className="tab-body">
              {tab === 'pace' && <PaceTab run={run} runs={all} />}
              {tab === 'sequence' && <SequenceTab run={run} onOpenPull={onOpenPull} />}
              {tab === 'players' && (
                <PlayersTab breakdown={kind === 'raid' ? raidBreakdown : dungeonBreakdown} scope={kind === 'raid' ? 'raid' : 'run'} />
              )}
              {tab === 'performance' && (
                <PerformanceTab
                  block={run}
                  durationMs={run.combatMs || run.durationMs}
                  rateNote={t(`run.rateNote.${kind}`)}
                />
              )}
              {tab === 'deaths' && <DeathsTab block={run} showContext />}
              {tab === 'mechanics' && <MechanicsTab block={run} />}
              {tab === 'casts' && <CastsTab block={run} />}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function RunHeader({ run, kind }: { run: RunReport; kind: RunKind }) {
  const res = resultOf(run)
  const missed = run.casts.filter((c) => c.interruptible).reduce((s, c) => s + c.completed, 0)
  const combatPct = run.durationMs ? Math.round((run.combatMs / run.durationMs) * 100) : 0
  const bossesPulled = new Set(run.bosses.map((b) => b.name)).size
  const bossesKilled = new Set(run.bosses.filter((b) => b.result === 'kill').map((b) => b.name)).size
  const wipes = run.bosses.filter((b) => b.result === 'wipe').length

  return (
    <header className="pull-header">
      <div className="ph-top">
        <div className="ph-title">
          <h2>
            {display(run.name)}
            {run.keyLevel ? <span className="muted"> +{run.keyLevel}</span> : null}
          </h2>
          <p className="muted small">
            {difficultyName(run.difficultyId)} · {tn('report.players', run.players.length)} · {logTime(run.startedAt)}
          </p>
        </div>
        <ShareButton target={{ kind: 'run', id: run.id }} />
      </div>
      <div className="stat-tiles">
        <Tile label={t('report.col.result')} value={<span className={`badge big ${res.cls}`}>{res.text}</span>} />
        <Tile label={t('report.col.duration')} value={formatDuration(run.durationMs)} />
        <Tile label={t('run.tiles.inCombat')} value={formatDuration(run.combatMs)} hint={t('run.tiles.inCombatHint', { pct: combatPct })} />
        {kind === 'raid' ? (
          <>
            <Tile label={t('run.tiles.bossesKilled')} value={`${bossesKilled}/${bossesPulled}`} hint={t('run.tiles.bossesKilledHint')} />
            <Tile label={t('run.tiles.wipes')} value={String(wipes)} bad={wipes > 0} />
          </>
        ) : (
          <>
            <Tile label={t('run.tiles.trashPulls')} value={String(run.trashPulls)} />
            <Tile label={t('run.tiles.bosses')} value={`${run.bossesKilled}/${run.bossPulls}`} hint={t('run.tiles.bossesHint')} />
          </>
        )}
        <Tile label={t('report.col.deaths')} value={String(run.deathCount)} />
        <Tile label={t('report.col.missedKicks')} value={String(missed)} bad={missed > 0} />
      </div>
    </header>
  )
}
