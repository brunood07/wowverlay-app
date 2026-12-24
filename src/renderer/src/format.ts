const nf = (digits: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const NF0 = nf(0)
const NF1 = nf(1)
const NF2 = nf(2)

/** 4.450.000 → "4,45M"; 183.300 → "183,3K" (formato pt-BR). */
export function formatNumber(n: number): string {
  const a = Math.abs(n)
  if (a >= 1e9) return `${NF2.format(n / 1e9)}B`
  if (a >= 1e6) return `${NF2.format(n / 1e6)}M`
  if (a >= 1e3) return `${NF1.format(n / 1e3)}K`
  return NF0.format(Math.round(n))
}

export function formatPercent(ratio: number): string {
  if (!Number.isFinite(ratio)) return '0%'
  return `${NF0.format(Math.round(ratio * 100))}%`
}

/** Segundos relativos com uma casa: −6,0 s (sem "−0,0"). */
export function formatSeconds(ms: number): string {
  const s = Math.round(ms / 100) / 10
  if (s === 0) return '0,0 s'
  return `${s < 0 ? '−' : ''}${NF1.format(Math.abs(s))} s`
}

export function formatAgo(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 10) return 'agora'
  if (s < 60) return `há ${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `há ${m} min`
  return `há ${Math.floor(m / 60)} h`
}

export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = s.toString().padStart(2, '0')
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
