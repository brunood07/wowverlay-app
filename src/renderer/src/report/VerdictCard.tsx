import { useMemo, useRef, useState } from 'react'
import type { PullReport, PullSummary, TimelineMark } from '../../../shared/types'
import { buildVerdict, clock } from '../../../shared/verdict'

const MARK_LABEL: Record<TimelineMark['kind'], string> = { lust: 'Lust', raidcd: 'CD de raide', bres: 'B-res' }

/** "Por que wipou?": o que decidiu o pull, em poucas frases, mais a linha do tempo. */
export function VerdictCard({
  report,
  attempts,
  best,
  includePrep = true
}: {
  report: PullReport
  /** Tentativas do mesmo chefe e dificuldade */
  attempts: PullSummary[]
  /** Melhor tentativa (outra), para comparar a curva */
  best: PullReport | null
  /** Mostra a frase de preparação (sem flask/comida) */
  includePrep?: boolean
}) {
  const verdict = useMemo(() => {
    const v = buildVerdict(report, attempts)
    return includePrep ? v : { ...v, points: v.points.filter((p) => !p.text.startsWith('Preparação:')) }
  }, [report, attempts, includePrep])
  return (
    <section className={`verdict ${report.result}`}>
      <p className="verdict-headline">{verdict.headline}</p>
      {verdict.points.length > 0 && (
        <ul className="verdict-points">
          {verdict.points.map((p, i) => (
            <li key={i} className={p.tone}>
              {p.text}
            </li>
          ))}
        </ul>
      )}
      {report.timeline && report.timeline.bossHp.length > 1 && <Timeline report={report} best={best} />}
    </section>
  )
}

const W = 1000
const H = 120

function path(samples: [number, number][], scaleMs: number): string {
  return samples
    .map(([t, hp], i) => `${i === 0 ? 'M' : 'L'}${((t / scaleMs) * W).toFixed(1)},${(H - (hp / 100) * H).toFixed(1)}`)
    .join(' ')
}

function Timeline({ report, best }: { report: PullReport; best: PullReport | null }) {
  const tl = report.timeline!
  const bestTl = best?.timeline && best.timeline.bossHp.length > 1 ? best.timeline : null
  const scaleMs = Math.max(report.durationMs, bestTl ? best!.durationMs : 0, 1)
  const box = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ x: number; t: number } | null>(null)

  const hpAt = (samples: [number, number][], t: number) => {
    let v: number | null = null
    for (const [st, hp] of samples) {
      if (st > t) break
      v = hp
    }
    return v
  }

  function move(e: React.MouseEvent) {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    const x = Math.min(Math.max(0, e.clientX - r.left), r.width)
    setHover({ x, t: (x / r.width) * scaleMs })
  }

  const pos = (ms: number) => `${Math.min(100, (ms / scaleMs) * 100)}%`
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * scaleMs)
  const hoverHp = hover ? hpAt(tl.bossHp, hover.t) : null
  const hoverBest = hover && bestTl ? hpAt(bestTl.bossHp, hover.t) : null

  return (
    <div className="timeline">
      <div className="timeline-legend small muted">
        <span className="lg lg-line">Vida do chefe</span>
        {bestTl && (
          <span className="lg lg-dashed">
            Melhor tentativa (#{best!.attempt}
            {best!.bossHpPct !== null ? `, ${String(best!.bossHpPct).replace('.', ',')}%` : ''})
          </span>
        )}
        {report.deaths.length > 0 && <span className="lg lg-dot death">Morte</span>}
        {(['lust', 'raidcd', 'bres'] as const)
          .filter((k) => tl.marks.some((m) => m.kind === k))
          .map((k) => (
            <span key={k} className={`lg lg-bar ${k}`}>
              {MARK_LABEL[k]}
            </span>
          ))}
      </div>
      <div className="timeline-plot" ref={box} onMouseMove={move} onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          {[25, 50, 75].map((y) => (
            <line key={y} className="grid" x1={0} x2={W} y1={H - (y / 100) * H} y2={H - (y / 100) * H} />
          ))}
          {bestTl && <path className="hp best" d={path(bestTl.bossHp, scaleMs)} />}
          <path className="hp" d={path(tl.bossHp, scaleMs)} />
        </svg>
        {tl.marks.map((m, i) => (
          <span
            key={i}
            className={`tl-mark ${m.kind}`}
            style={{ left: pos(m.offsetMs) }}
            title={`${clock(m.offsetMs)} · ${MARK_LABEL[m.kind]}: ${m.ability} (${m.name}${m.target ? ` → ${m.target}` : ''})`}
          />
        ))}
        {report.deaths.map((d) => (
          <span
            key={d.order}
            className="tl-death"
            style={{ left: pos(d.offsetMs) }}
            title={`${clock(d.offsetMs)} · ${d.order}ª morte: ${d.name} (${d.ability})`}
          />
        ))}
        {hover && (
          <>
            <span className="tl-cursor" style={{ left: hover.x }} />
            <span className={`tl-readout ${hover.x > 160 ? 'left' : ''}`} style={{ left: hover.x }}>
              {clock(hover.t)}
              {hoverHp !== null && ` · ${String(hoverHp).replace('.', ',')}%`}
              {hoverBest !== null && <span className="muted"> (melhor: {String(hoverBest).replace('.', ',')}%)</span>}
            </span>
          </>
        )}
      </div>
      <div className="timeline-axis small muted">
        {ticks.map((t, i) => (
          <span key={i} style={{ left: pos(t) }}>
            {clock(t)}
          </span>
        ))}
      </div>
    </div>
  )
}
