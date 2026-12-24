// Gráficos do relatório (SVG/HTML sem biblioteca). Regras: marcas finas, grade sólida e discreta,
// uma cor de destaque (a da classe, clareada para contraste) + cinza; verde/vermelho só com ícone e rótulo
// (são indistinguíveis em daltonismo). Todo gráfico tem tooltip, e a tabela da aba é a versão em texto.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { display, formatPct, t } from '../../../shared/i18n'
import { formatDuration } from '../format'

// ---------- Tooltip ----------

interface Tip {
  x: number
  y: number
  content: ReactNode
}

/** Tooltip posicionado dentro do contêiner do gráfico (que precisa ser position: relative). */
function useTip() {
  const box = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<Tip | null>(null)
  const show = (e: { clientX: number; clientY: number }, content: ReactNode) => {
    const r = box.current?.getBoundingClientRect()
    if (r) setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content })
  }
  const hide = () => setTip(null)
  const node = tip && (
    <div className={`chart-tip ${tip.x > (box.current?.clientWidth ?? 0) / 2 ? 'left' : ''}`} style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  )
  return { box, show, hide, node }
}

/** Linha do tooltip: valor em destaque, rótulo depois. */
export function TipRow({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="tip-row">
      <b>{value}</b> <span>{label}</span>
    </div>
  )
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

// ---------- Progressão (colunas de % de vida do chefe) ----------

export interface ProgressItem {
  key: string
  /** Rótulo no eixo (ex.: "#3") */
  label: string
  /** % de vida do chefe no fim (null = sem dado) */
  hp: number | null
  kill: boolean
  /** Melhor wipe do grupo: fica na cor de destaque */
  best?: boolean
  /** Pull aberto no relatório */
  selected?: boolean
  tip: ReactNode
  onClick?: () => void
}

export interface ProgressGroup {
  label: string
  from: number
  to: number
}

const PLOT_H = 150
const AXIS_W = 34
const BAR_MAX = 24

/**
 * Colunas com a vida do chefe ao fim de cada tentativa (mais baixa = mais perto do kill).
 * Kill não tem coluna: vira um ✓ com rótulo na base. Grupos (chefes da noite) recebem um rótulo embaixo.
 */
export function ProgressChart({ items, groups }: { items: ProgressItem[]; groups?: ProgressGroup[] }) {
  const { box, show, hide, node } = useTip()
  const [wrap, width] = useWidth<HTMLDivElement>()
  const groupBand = groups?.length ? 22 : 0
  const h = PLOT_H + 22 + groupBand
  const plotW = Math.max(0, width - AXIS_W)
  const slot = items.length ? plotW / items.length : 0
  const bar = Math.max(3, Math.min(BAR_MAX, slot * 0.62))
  const y = (hp: number) => PLOT_H - (hp / 100) * PLOT_H
  const showLabels = slot >= 22 // rótulo de cada tentativa só quando cabe

  return (
    <div className="chart" ref={box}>
      <div ref={wrap} className="chart-plot" onMouseLeave={hide}>
        {width > 0 && (
          <svg width={width} height={h} role="img" aria-label={t('charts.progress.aria')}>
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line className={v === 0 ? 'c-base' : 'c-grid'} x1={AXIS_W} x2={width} y1={y(v)} y2={y(v)} />
                <text className="c-tick" x={AXIS_W - 6} y={y(v) + 4} textAnchor="end">
                  {v}%
                </text>
              </g>
            ))}
            {items.map((it, i) => {
              const cx = AXIS_W + slot * i + slot / 2
              const hp = it.hp ?? 0
              const top = y(hp)
              const cls = it.best ? 'c-bar accent' : 'c-bar'
              return (
                <g
                  key={it.key}
                  className={`c-col ${it.selected ? 'selected' : ''} ${it.onClick ? 'clickable' : ''}`}
                  onMouseMove={(e) => show(e, it.tip)}
                  onClick={it.onClick}
                  tabIndex={it.onClick ? 0 : -1}
                  onKeyDown={(e) => e.key === 'Enter' && it.onClick?.()}
                  onFocus={(e) => {
                    const r = (e.target as SVGGElement).getBoundingClientRect()
                    show({ clientX: r.left + r.width / 2, clientY: r.top }, it.tip)
                  }}
                  onBlur={hide}
                >
                  {/* área de clique maior que a barra */}
                  <rect className="c-hit" x={cx - slot / 2} y={0} width={slot} height={PLOT_H + 20} />
                  {it.selected && <rect className="c-sel" x={cx - slot / 2 + 1} y={0} width={slot - 2} height={PLOT_H} rx={4} />}
                  {it.kill ? (
                    <g className="c-kill">
                      <circle cx={cx} cy={PLOT_H - 9} r={7} />
                      <path d={`M${cx - 3.5} ${PLOT_H - 9} l2.5 2.5 l4.5 -5`} />
                    </g>
                  ) : (
                    hp > 0 && <path className={cls} d={roundedTop(cx - bar / 2, top, bar, PLOT_H - top, Math.min(4, bar / 2))} />
                  )}
                  {(it.best || it.selected) && !it.kill && it.hp !== null && (
                    <text className="c-val" x={cx} y={top - 6} textAnchor="middle">
                      {formatPct(it.hp)}
                    </text>
                  )}
                  {showLabels && (
                    <text className="c-tick" x={cx} y={PLOT_H + 16} textAnchor="middle">
                      {it.label}
                    </text>
                  )}
                </g>
              )
            })}
            {groups?.map((g, i) => {
              const x1 = AXIS_W + slot * g.from + 2
              const x2 = AXIS_W + slot * (g.to + 1) - 2
              return (
                <g key={i}>
                  <line className="c-group" x1={x1} x2={x2} y1={PLOT_H + 24} y2={PLOT_H + 24} />
                  <text className="c-group-label" x={(x1 + x2) / 2} y={PLOT_H + 38} textAnchor="middle">
                    {fit(g.label, x2 - x1)}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
      </div>
      {node}
    </div>
  )
}

/** Retângulo com os cantos de cima arredondados (base reta, apoiada no eixo). */
function roundedTop(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, h)
  return `M${x} ${y + h} V${y + rr} Q${x} ${y} ${x + rr} ${y} H${x + w - rr} Q${x + w} ${y} ${x + w} ${y + rr} V${y + h} Z`
}

/** Corta o rótulo para caber na largura (≈ 6,5 px por caractere a 11 px). */
function fit(s: string, px: number): string {
  const max = Math.floor(px / 6.5)
  return s.length <= max ? s : max <= 1 ? '' : `${s.slice(0, max - 1)}…`
}

// ---------- Vida do jogador antes da morte ----------

export interface HpPoint {
  /** ms antes da morte (negativo) */
  t: number
  hp: number | null
  kind: 'hit' | 'heal'
  tip: ReactNode
}

/** Vida do jogador nos últimos segundos, com cada golpe e cura marcado; a morte fica no fim (0 s). */
export function HpChart({ points, windowMs = 10000 }: { points: HpPoint[]; windowMs?: number }) {
  const { box, show, hide, node } = useTip()
  const [wrap, width] = useWidth<HTMLDivElement>()
  const H = 110
  const plotW = Math.max(0, width - AXIS_W - 8)
  const x = (ms: number) => AXIS_W + ((ms + windowMs) / windowMs) * plotW
  const y = (hp: number) => 8 + (H - 16) * (1 - hp / 100)
  const withHp = points.filter((p) => p.hp !== null)
  const line = withHp.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.hp!).toFixed(1)}`).join(' ')

  return (
    <div className="chart" ref={box}>
      <div ref={wrap} className="chart-plot" onMouseLeave={hide}>
        {width > 0 && (
          <svg width={width} height={H + 20} role="img" aria-label={t('charts.hp.aria')}>
            {[0, 50, 100].map((v) => (
              <g key={v}>
                <line className={v === 0 ? 'c-base' : 'c-grid'} x1={AXIS_W} x2={AXIS_W + plotW} y1={y(v)} y2={y(v)} />
                <text className="c-tick" x={AXIS_W - 6} y={y(v) + 4} textAnchor="end">
                  {v}%
                </text>
              </g>
            ))}
            {[-10, -5, 0].map((s) => (
              <text key={s} className="c-tick" x={x(s * 1000)} y={H + 14} textAnchor={s === 0 ? 'end' : s === -10 ? 'start' : 'middle'}>
                {s === 0 ? t('charts.hp.death') : `${s} s`}
              </text>
            ))}
            {line && <path className="c-line" d={line} />}
            {points.map((p, i) => {
              const cx = x(p.t)
              const cy = p.hp !== null ? y(p.hp) : H - 8
              return (
                <g key={i} onMouseMove={(e) => show(e, p.tip)}>
                  <circle className="c-hit" cx={cx} cy={cy} r={12} />
                  {p.kind === 'hit' ? (
                    <rect className="c-dot hit" x={cx - 4} y={cy - 4} width={8} height={8} rx={1.5} />
                  ) : (
                    <circle className="c-dot heal" cx={cx} cy={cy} r={4.5} />
                  )}
                </g>
              )
            })}
          </svg>
        )}
      </div>
      <div className="chart-legend small muted">
        <span className="lk hit">{t('charts.hp.hit')}</span>
        <span className="lk heal">{t('charts.hp.heal')}</span>
      </div>
      {node}
    </div>
  )
}

// ---------- Mapa de calor ----------

export interface HeatRow {
  key: string
  label: ReactNode
  cells: number[]
}

/**
 * Grade linha × coluna com a intensidade em um tom só (mais escuro = mais). Os números ficam nas células
 * porque a grade é lida como uma tabela; o tooltip repete linha, coluna e valor.
 */
export function Heatmap({
  columns,
  rows,
  cellTip
}: {
  columns: string[]
  rows: HeatRow[]
  cellTip: (row: HeatRow, col: number, value: number) => ReactNode
}) {
  const { box, show, hide, node } = useTip()
  const max = Math.max(1, ...rows.flatMap((r) => r.cells))
  return (
    <div className="chart heat" ref={box} onMouseLeave={hide}>
      <div className="heat-grid" style={{ gridTemplateColumns: `minmax(110px, 160px) repeat(${columns.length}, minmax(64px, 1fr))` }}>
        <span />
        {columns.map((c, i) => (
          <span key={i} className="heat-col" title={c}>
            {c}
          </span>
        ))}
        {rows.map((r) => (
          <div key={r.key} className="heat-row" role="row">
            <span className="heat-name">{r.label}</span>
            {r.cells.map((v, i) => (
              <span
                key={i}
                className={`heat-cell ${v ? '' : 'zero'} ${v / max > 0.55 ? 'strong' : ''}`}
                style={{ '--heat': v ? 0.16 + 0.84 * (v / max) : 0 } as CSSProperties}
                onMouseMove={(e) => show(e, cellTip(r, i, v))}
              >
                {v || ''}
              </span>
            ))}
          </div>
        ))}
      </div>
      {node}
    </div>
  )
}

// ---------- Barras ----------

/** Barra fina dentro de uma célula de tabela (o número fica ao lado, no texto). */
export function InlineBar({ value, max, tone = 'accent' }: { value: number; max: number; tone?: 'accent' | 'bad' | 'muted' }) {
  return (
    <span className="inline-bar" aria-hidden>
      <i className={tone} style={{ width: `${max > 0 ? Math.max(2, (value / max) * 100) : 0}%` }} />
    </span>
  )
}

/** Barra dividida em duas partes (ex.: interrompidas × passaram); o texto ao lado traz os números. */
export function SplitBar({ a, b, aTone = 'muted', bTone = 'bad' }: { a: number; b: number; aTone?: string; bTone?: string }) {
  const total = a + b
  if (!total) return null
  return (
    <span className="split-bar" aria-hidden>
      {a > 0 && <i className={aTone} style={{ flexGrow: a }} />}
      {b > 0 && <i className={bTone} style={{ flexGrow: b }} />}
    </span>
  )
}

/** Ranking em barras horizontais (uma cor só): nome, barra alinhada e o valor. */
export function RankBars({ rows, format = String }: { rows: { key: string; label: ReactNode; value: number; tip?: ReactNode }[]; format?: (n: number) => string }) {
  const { box, show, hide, node } = useTip()
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="chart rank" ref={box} onMouseLeave={hide}>
      {rows.map((r) => (
        <div key={r.key} className="rank-row" onMouseMove={(e) => r.tip && show(e, r.tip)}>
          <span className="rank-label">{r.label}</span>
          <span className="rank-track">
            <i style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </span>
          <span className="rank-value">{format(r.value)}</span>
        </div>
      ))}
      {node}
    </div>
  )
}

// ---------- Peças comuns dos gráficos de progressão ----------

/** Legenda: melhor wipe (destaque), outros wipes (cinza) e kill (✓). */
export function ProgressLegend() {
  return (
    <div className="chart-legend small muted">
      <span className="lk accent">{t('charts.progress.best')}</span>
      <span className="lk muted">{t('charts.progress.wipe')}</span>
      <span className="lk kill">{t('charts.progress.kill')}</span>
    </div>
  )
}

/** Tooltip de um pull: resultado/vida em destaque, depois duração e mortes. */
export function PullTip({
  p
}: {
  p: { attempt: number; result: string; bossHpPct?: number | null; durationMs: number; deathCount?: number; name?: string }
}) {
  return (
    <>
      <div className="tip-title">
        {p.name ? `${display(p.name)} · ` : ''}#{p.attempt}
      </div>
      {p.result === 'kill' ? (
        <TipRow value="✓" label={t('result.kill')} />
      ) : (
        <TipRow value={p.bossHpPct != null ? formatPct(p.bossHpPct) : '—'} label={t('report.col.bossHp')} />
      )}
      <TipRow value={formatDuration(p.durationMs)} label={t('report.col.duration')} />
      {p.deathCount != null && <TipRow value={p.deathCount} label={t('report.col.deaths')} />}
    </>
  )
}
