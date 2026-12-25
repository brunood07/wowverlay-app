import { display, intlTag, t, tn } from '../../../shared/i18n'
import { useEffect, useRef, useState } from 'react'
import { duration, groupBosses, problems } from '../../../shared/export/discordText'
import { summarizePrep } from '../../../shared/prep'
import type { PullReport, PullSummary, RunReport, ShareConfig, ShareTarget } from '../../../shared/types'
import { clock } from '../../../shared/verdict'
import iconUrl from '../../../../resources/icons/icon.svg'
import { difficultyName, formatHp, resultLabel } from '../pulls'
import { Tile } from '../report/Report'
import { VerdictCard } from '../report/VerdictCard'
import { applyShareOptions, loadShareData, type ShareData } from './data'

const MAX_DEATHS = 8

/** Data do log (hora local tratada como UTC). */
const dateLabel = (time: number) =>
  new Date(time).toLocaleDateString(intlTag(), { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' })

/** Cartão de 800 px para virar imagem (também usado na pré-visualização). */
export function ShareCard({ data, opts }: { data: ShareData; opts: ShareConfig }) {
  return (
    <div className="share-card">
      <div className="share-top">
        <span className="share-brand">
          <img src={iconUrl} alt="" /> WoWverlay
        </span>
        <span className="muted small">
          {dateLabel(data.kind === 'pull' ? data.report.startedAt : data.run.startedAt)}
        </span>
      </div>
      {data.kind === 'pull' ? (
        <PullCard report={data.report} attempts={data.attempts} best={data.best} opts={opts} note={data.note} />
      ) : (
        <RunCard run={data.run} pulls={data.pulls} />
      )}
      <div className="share-footer muted small">wowverlay.brunolabs.tech</div>
    </div>
  )
}

function PullCard({
  report: r,
  attempts,
  best,
  opts,
  note
}: {
  report: PullReport
  attempts: PullSummary[]
  best: PullReport | null
  opts: ShareConfig
  note: string | null
}) {
  const res = resultLabel(r)
  const prep = opts.includePrep && r.combatants?.length ? summarizePrep(r.combatants) : null
  return (
    <>
      <div className="share-title">
        <h1>
          {display(r.encounterName)} <span className="muted">#{r.attempt}</span>
        </h1>
        <span className="muted">{difficultyName(r.difficultyId)} · {tn('report.players', r.players.length)}</span>
      </div>
      <div className="stat-tiles share-tiles">
        <Tile label={t('report.col.result')} value={<span className={`badge big ${res.cls}`}>{res.text}</span>} />
        <Tile label={t('report.col.duration')} value={clock(r.durationMs)} />
        {r.result !== 'kill' && <Tile label={t('report.col.bossHp')} value={formatHp(r.bossHpPct)} />}
        <Tile label={t('report.col.deaths')} value={String(r.deathCount)} />
        <Tile label={t('report.col.missedKicks')} value={String(r.missedInterrupts)} bad={r.missedInterrupts > 0} />
      </div>
      <VerdictCard report={r} attempts={attempts} best={best} includePrep={opts.includePrep} />
      {note && <p className="share-note">✎ {note}</p>}
      {r.deaths.length > 0 && (
        <div className="share-section">
          <h2>{t('report.tabs.deaths')}</h2>
          <ol className="share-deaths">
            {r.deaths.slice(0, MAX_DEATHS).map((d) => (
              <li key={d.order}>
                <span className="muted">{clock(d.offsetMs)}</span> <b>{display(d.name)}</b> <span className="muted">·</span>{' '}
                {display(d.ability)}
                {d.defensives.length === 0 && <span className="tag bad">{t('verdict.noDefensive')}</span>}
              </li>
            ))}
          </ol>
          {r.deaths.length > MAX_DEATHS && <p className="muted small">{t('share.andMore', { n: r.deaths.length - MAX_DEATHS })}</p>}
        </div>
      )}
      {prep && (prep.noFlask.length > 0 || prep.noFood.length > 0) && (
        <div className="share-section small">
          <h2>{t('report.tabs.prep')}</h2>
          {prep.noFlask.length > 0 && (
            <p>
              <span className="muted">{t('prep.noFlask')}:</span> {prep.noFlask.map((c) => display(c.name)).join(', ')}
            </p>
          )}
          {prep.noFood.length > 0 && (
            <p>
              <span className="muted">{t('prep.noFood')}:</span> {prep.noFood.map((c) => display(c.name)).join(', ')}
            </p>
          )}
        </div>
      )}
    </>
  )
}

function RunCard({ run, pulls }: { run: RunReport; pulls: PullReport[] }) {
  const raid = (run.kind ?? 'dungeon') === 'raid'
  const groups = groupBosses(run.bosses)
  const issues = problems(run, pulls)
  const wipes = run.bosses.filter((b) => b.result === 'wipe').length
  const kills = groups.filter((g) => g.killedAt !== null).length
  const missed = run.casts.filter((c) => c.interruptible).reduce((s, c) => s + c.completed, 0)
  const keyResult = run.result === 'completed' || run.result === 'failed' ? t(`run.result.${run.result}`) : null

  return (
    <>
      <div className="share-title">
        <h1>
          {raid ? t('discord.raidNight', { name: display(run.name) }) : display(run.name)}
          {run.keyLevel ? <span className="muted"> +{run.keyLevel}</span> : null}
        </h1>
        <span className="muted">{difficultyName(run.difficultyId)} · {tn('report.players', run.players.length)}</span>
      </div>
      <div className="stat-tiles share-tiles">
        {keyResult && (
          <Tile label={t('report.col.result')} value={<span className={`badge big ${run.result === 'completed' ? 'kill' : 'wipe'}`}>{keyResult}</span>} />
        )}
        <Tile label={t('report.col.duration')} value={duration(run.durationMs)} />
        {raid ? (
          <>
            <Tile label={t('attempts.kills')} value={`${kills}/${groups.length}`} />
            <Tile label={t('run.tiles.wipes')} value={String(wipes)} bad={wipes > 0} />
          </>
        ) : (
          <Tile label={t('run.tiles.inCombat')} value={duration(run.combatMs)} />
        )}
        <Tile label={t('report.col.deaths')} value={String(run.deathCount)} />
        <Tile label={t('report.col.missedKicks')} value={String(missed)} bad={missed > 0} />
      </div>

      {groups.length > 0 && (
        <div className="share-section">
          <h2>{t('discord.bosses')}</h2>
          <table className="rtable share-bosses">
            <tbody>
              {groups.map((g) => (
                <tr key={g.name}>
                  <td>
                    <span className={`badge ${g.killedAt !== null ? 'kill' : 'wipe'}`}>{g.killedAt !== null ? t('result.kill') : t('result.wipe')}</span>
                  </td>
                  <td>
                    <b>{display(g.name)}</b>
                  </td>
                  <td className="muted">
                    {[
                      g.killedAt !== null && raid ? t('discord.killAt', { n: g.killedAt }) : '',
                      g.wipes > 0 ? tn('discord.wipes', g.wipes) : '',
                      g.bestHp !== null && g.killedAt === null ? t('discord.best', { hp: formatHp(g.bestHp) }) : '',
                      !raid && g.deaths > 0 ? tn('discord.deathsCount', g.deaths) : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </td>
                  <td className="num">{duration(g.timeMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {issues.length > 0 && (
        <div className="share-section">
          <h2>{t('discord.weighed')}</h2>
          <ul className="verdict-points">
            {issues.map((s, i) => (
              <li key={i} className="warn">
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

/** Rota #/card?kind=pull&id=…: desenha o cartão e avisa o processo principal para capturar. */
export function CardPage({ target }: { target: ShareTarget }) {
  const [state, setState] = useState<{ data: ShareData; opts: ShareConfig } | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void Promise.all([loadShareData(target), window.api.getConfig()]).then(([data, cfg]) => {
      if (data) setState({ data: applyShareOptions(data, cfg.share), opts: cfg.share })
    })
  }, [])

  useEffect(() => {
    if (!state || !box.current) return
    // Espera fontes e imagens antes de medir
    void document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        const r = box.current!.getBoundingClientRect()
        window.api.cardReady({ width: Math.ceil(r.width), height: Math.ceil(r.height) })
      })
    )
  }, [state])

  return <div ref={box} className="card-page">{state && <ShareCard data={state.data} opts={state.opts} />}</div>
}
