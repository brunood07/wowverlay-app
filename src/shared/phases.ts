// "Em que fase wipou?". O combat log não marca as fases, então elas são deduzidas da curva de vida do chefe:
// uma intermissão é um trecho em que a vida dele para de cair (imune, fora de alcance, troca de alvo).
// As divisas das fases vêm da tentativa que foi mais longe; com elas, qualquer wipe ganha uma fase.

/** Trecho mínimo sem a vida cair para contar como intermissão */
export const PLATEAU_MS = 10_000
/** Queda máxima (pontos de %) dentro de um trecho para ainda ser "parada" */
const PLATEAU_DROP = 0.5
/** Ignora o começo (posicionamento) e o fim (wipe/kill) da luta */
const EDGE_MS = 8_000
/** Divisas a menos disto (pontos de %) são a mesma */
const MERGE_PCT = 3

export interface Intermission {
  startMs: number
  endMs: number
  /** Vida do chefe durante a parada */
  hp: number
}

/** Trechos em que a vida do chefe não caiu por pelo menos PLATEAU_MS (com o chefe vivo). */
export function detectIntermissions(samples: [number, number][], durationMs: number): Intermission[] {
  if (samples.length < 2) return []
  const out: Intermission[] = []
  let i = 0
  while (i < samples.length - 1) {
    const [t0, hp0] = samples[i]!
    // estende enquanto a vida não cair mais que PLATEAU_DROP desde o início do trecho
    let j = i
    while (j + 1 < samples.length && hp0 - samples[j + 1]![1] <= PLATEAU_DROP) j++
    // fim do trecho: a próxima amostra (quando a vida volta a cair) ou o fim da luta
    const end = j + 1 < samples.length ? samples[j + 1]![0] : durationMs
    const long = end - t0 >= PLATEAU_MS
    const inside = t0 >= EDGE_MS && end <= durationMs - EDGE_MS && j + 1 < samples.length
    if (long && inside && hp0 > 0) out.push({ startMs: t0, endMs: end, hp: hp0 })
    i = j > i ? j : i + 1
  }
  return out
}

/** Vidas (desc) em que a luta muda de fase, pela tentativa de referência */
export function phaseThresholds(samples: [number, number][], durationMs: number): number[] {
  const out: number[] = []
  for (const im of detectIntermissions(samples, durationMs)) {
    if (!out.some((h) => Math.abs(h - im.hp) < MERGE_PCT)) out.push(im.hp)
  }
  return out.sort((a, b) => b - a)
}

export interface WipePhase {
  /** 1 = primeira fase */
  phase: number
  /** Morreu durante a intermissão que fecha a fase (chefe parado na divisa) */
  inIntermission: boolean
}

/** Em que fase um wipe terminou, pela vida final do chefe */
export function phaseOf(hpPct: number, thresholds: number[]): WipePhase {
  let phase = 1
  for (const h of thresholds) {
    if (Math.abs(hpPct - h) <= 1) return { phase, inIntermission: true }
    if (hpPct < h) phase++
  }
  return { phase, inIntermission: false }
}

export interface PhaseSummary {
  /** Quantas fases a luta tem (divisas + 1) */
  phases: number
  thresholds: number[]
  /** Wipes por fase (índice 0 = fase 1) */
  wipes: number[]
  /** Fase com mais wipes (1 = primeira), ou null se não há wipes */
  worst: number | null
  totalWipes: number
}

/** Conta os wipes por fase. Sem divisas (luta sem intermissão detectável), não há resumo. */
export function summarizePhases(wipeHps: number[], thresholds: number[]): PhaseSummary | null {
  if (thresholds.length === 0) return null
  const wipes = new Array(thresholds.length + 1).fill(0) as number[]
  for (const hp of wipeHps) wipes[phaseOf(hp, thresholds).phase - 1]!++
  const total = wipeHps.length
  const max = Math.max(...wipes)
  return { phases: wipes.length, thresholds, wipes, worst: total ? wipes.indexOf(max) + 1 : null, totalWipes: total }
}

/** Faixa de vida de uma fase ("100% → 65%") */
export function phaseRange(phase: number, thresholds: number[]): [number, number] {
  const top = phase === 1 ? 100 : thresholds[phase - 2]!
  const bottom = phase - 1 < thresholds.length ? thresholds[phase - 1]! : 0
  return [top, bottom]
}
