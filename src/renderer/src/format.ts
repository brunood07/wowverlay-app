import { intlTag, t } from '../../shared/i18n'

/** Formatadores no idioma atual (o idioma só muda recarregando a janela). */
const nf = (digits: number) =>
  new Intl.NumberFormat(intlTag(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
let cache: { tag: string; nf0: Intl.NumberFormat; nf1: Intl.NumberFormat; nf2: Intl.NumberFormat } | null = null
function fmt() {
  if (!cache || cache.tag !== intlTag()) cache = { tag: intlTag(), nf0: nf(0), nf1: nf(1), nf2: nf(2) }
  return cache
}

/** 4.450.000 → "4,45M"; 183.300 → "183,3K" (separador decimal do idioma). */
export function formatNumber(n: number): string {
  const { nf0, nf1, nf2 } = fmt()
  const a = Math.abs(n)
  if (a >= 1e9) return `${nf2.format(n / 1e9)}B`
  if (a >= 1e6) return `${nf2.format(n / 1e6)}M`
  if (a >= 1e3) return `${nf1.format(n / 1e3)}K`
  return nf0.format(Math.round(n))
}

export function formatPercent(ratio: number): string {
  if (!Number.isFinite(ratio)) return '0%'
  return `${fmt().nf0.format(Math.round(ratio * 100))}%`
}

/** Segundos relativos com uma casa: −6,0 s (sem "−0,0"). */
export function formatSeconds(ms: number): string {
  const s = Math.round(ms / 100) / 10
  if (s === 0) return `${fmt().nf1.format(0)} s`
  return `${s < 0 ? '−' : ''}${fmt().nf1.format(Math.abs(s))} s`
}

export function formatAgo(ms: number): string {
  const s = Math.floor(ms / 1000)
  if (s < 10) return t('time.now')
  if (s < 60) return t('time.secondsAgo', { n: s })
  const m = Math.floor(s / 60)
  if (m < 60) return t('time.minutesAgo', { n: m })
  return t('time.hoursAgo', { n: Math.floor(m / 60) })
}

export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = s.toString().padStart(2, '0')
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
