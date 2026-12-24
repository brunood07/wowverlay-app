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
import { byDay, logTime, SideHeader, Tabs, Tile } from './Report'
import { SequenceTab } from './SequenceTab'

type Tab = 'sequence' | 'players' | 'performance' | 'deaths' | 'mechanics' | 'casts'

const RESULT: Record<RunResult, { text: string; cls: string }> = {
  inProgress: { text: 'Em andamento', cls: 'live' },
  finished: { text: 'Concluída', cls: 'neutral' },
  completed: { text: 'Key concluída', cls: 'kill' },
  failed: { text: 'Key não concluída', cls: 'wipe' }
}
const resultOf = (r: RunSummary) => (r.outside ? { text: 'Fora da instância', cls: 'neutral' } : RESULT[r.result])
const kindOf = (r: RunSummary): RunKind => r.kind ?? 'dungeon'

const TEXT: Record<RunKind, { empty: string; select: string; tabs: Tab[] }> = {
  dungeon: {
    empty:
      'Nenhuma run registrada ainda. Uma run começa ao entrar numa dungeon (ou no início da key) e termina ao sair dela ou ao concluir a key.',
    select: 'Selecione uma run à esquerda.',
    tabs: ['players', 'performance', 'deaths', 'mechanics', 'casts', 'sequence']
  },
  raid: {
    empty:
      'Nenhuma raide registrada ainda. Uma noite de raide começa ao entrar na instância e termina ao sair dela (voltar em até 15 min continua a mesma).',
    select: 'Selecione uma raide à esquerda.',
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
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [follow, setFollow] = useState(true)
  const [run, setRun] = useState<RunReport | null>(null)
  const [tab, setTab] = useState<Tab>(TEXT[kind].tabs[0])
  const [raidBreakdown, setRaidBreakdown] = useState<PlayerBreakdown | null>(null)
  const runs = useMemo(() => all.filter((r) => kindOf(r) === kind), [all, kind])

  useEffect(() => {
    void window.api.listRuns().then(setAll)
    return window.api.onRunsChanged(setAll)
  }, [])

  useEffect(() => {
    if (runs.length === 0) return
    if (follow || !selectedId || !runs.some((r) => r.id === selectedId)) setSelectedId(runs[0].id)
  }, [runs, follow, selectedId])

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

  function select(id: string) {
    setSelectedId(id)
    setFollow(id === runs[0]?.id)
  }

  const labels: Record<Tab, string> = {
    sequence: kind === 'raid' ? 'Sequência de chefes' : 'Chefes',
    players: 'Jogadores',
    performance: 'Dano e cura',
    deaths: 'Mortes',
    mechanics: 'Mecânicas',
    casts: 'Casts'
  }

  return (
    <div className="report">
      <aside className="report-side">
        <SideHeader switcher={switcher} follow={follow} onFollow={setFollow} />
        <div className="side-list">
          {runs.length === 0 && <p className="muted small side-empty">{TEXT[kind].empty}</p>}
          {byDay(runs).map((d) => (
            <section key={d.label} className="side-day">
              <h2 className="side-day-title">{d.label}</h2>
              {d.items.map((r) => {
                const res = resultOf(r)
                return (
                  <button key={r.id} className={`side-run ${r.id === selectedId ? 'active' : ''}`} onClick={() => select(r.id)}>
                    <span className="srun-name" title={r.name}>
                      {r.name}
                      {r.keyLevel ? <span className="srun-key"> +{r.keyLevel}</span> : null}
                    </span>
                    <span className={`sr-res ${res.cls}`}>{res.text}</span>
                    <span className="srun-meta">
                      {difficultyName(r.difficultyId)} · {formatDuration(r.durationMs)} ·{' '}
                      {kind === 'raid'
                        ? `${r.bossesKilled} ${r.bossesKilled === 1 ? 'kill' : 'kills'} em ${r.bossPulls} pulls`
                        : `${r.bossesKilled}/${r.bossPulls} chefes`}
                      {r.deathCount > 0 && ` · ${r.deathCount} ${r.deathCount === 1 ? 'morte' : 'mortes'}`}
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
          <div className="report-empty muted">{TEXT[kind].select}</div>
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
              {tab === 'sequence' && <SequenceTab run={run} onOpenPull={onOpenPull} />}
              {tab === 'players' && (
                <PlayersTab breakdown={kind === 'raid' ? raidBreakdown : dungeonBreakdown} scope={kind === 'raid' ? 'raid' : 'run'} />
              )}
              {tab === 'performance' && (
                <PerformanceTab
                  block={run}
                  durationMs={run.combatMs || run.durationMs}
                  rateNote={`DPS/HPS pelo tempo em combate ${kind === 'raid' ? 'da noite' : 'da run'} (sem contar deslocamento e pausas).`}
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
      <div>
        <h2>
          {run.name}
          {run.keyLevel ? <span className="muted"> +{run.keyLevel}</span> : null}
        </h2>
        <p className="muted small">
          {difficultyName(run.difficultyId)} · {run.players.length} jogadores · {logTime(run.startedAt)}
        </p>
      </div>
      <div className="stat-tiles">
        <Tile label="Resultado" value={<span className={`badge big ${res.cls}`}>{res.text}</span>} />
        <Tile label="Duração" value={formatDuration(run.durationMs)} />
        <Tile label="Em combate" value={formatDuration(run.combatMs)} hint={`${combatPct}% do tempo; o resto é deslocamento/pausa`} />
        {kind === 'raid' ? (
          <>
            <Tile label="Chefes mortos" value={`${bossesKilled}/${bossesPulled}`} hint="chefes diferentes mortos / puxados" />
            <Tile label="Pulls" value={String(run.bossPulls)} />
            <Tile label="Wipes" value={String(wipes)} bad={wipes > 0} />
          </>
        ) : (
          <>
            <Tile label="Pulls de trash" value={String(run.trashPulls)} />
            <Tile label="Chefes" value={`${run.bossesKilled}/${run.bossPulls}`} hint="mortos / pulls de chefe" />
          </>
        )}
        <Tile label="Mortes" value={String(run.deathCount)} />
        <Tile label="Kicks perdidos" value={String(missed)} bad={missed > 0} />
      </div>
    </header>
  )
}
