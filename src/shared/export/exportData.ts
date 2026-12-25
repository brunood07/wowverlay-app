// Exportar (Pro): o relatório de um pull/run como JSON completo ou CSV por jogador, para planilhas.
// Os números do CSV vêm das mesmas contas da tela (aggregatePlayers), então batem com o relatório.
import { aggregatePlayers } from '../aggregate'
import type { PullReport, RunReport } from '../types'

export interface CsvLabels {
  player: string
  damage: string
  healing: string
  overhealing: string
  damageTaken: string
  deaths: string
  firstDeaths: string
  deathsNoDefensive: string
  interrupts: string
  avoidableHits: string
  avoidableDamage: string
}

/** Campo de CSV: aspas quando preciso e sem fórmulas (planilhas executam =, +, -, @ no começo) */
export function csvCell(v: string | number, sep: string): string {
  let s = String(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return s.includes(sep) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * Uma linha por jogador. `sep` é ";" para planilhas em português/espanhol (vírgula é o separador decimal)
 * e "," em inglês. Começa com BOM para o Excel reconhecer UTF-8 (acentos nos nomes).
 */
export function reportCsv(report: PullReport | RunReport, kind: 'pull' | 'run', labels: CsvLabels, sep: ',' | ';'): string {
  const agg = aggregatePlayers([report], { excludeRaidWide: kind === 'pull' })
  const perf = new Map((report.performance ?? []).map((p) => [p.guid, p]))
  const byGuid = new Map(agg.players.map((p) => [p.guid, p]))
  // Todos os jogadores do pull, mesmo quem não morreu nem tomou mecânica
  const rows = report.players.map((pl) => {
    const a = byGuid.get(pl.guid)
    const p = perf.get(pl.guid)
    return [
      pl.name,
      p?.damage ?? 0,
      p?.healing ?? 0,
      p?.overhealing ?? 0,
      p?.damageTaken ?? 0,
      a?.deaths ?? 0,
      a?.firstDeaths ?? 0,
      a?.deathsNoDefensive ?? 0,
      a?.interrupts ?? 0,
      a?.avoidableHits ?? 0,
      a?.avoidableDamage ?? 0
    ] as (string | number)[]
  })
  rows.sort((x, y) => Number(y[1]) - Number(x[1]))
  const header = [
    labels.player,
    labels.damage,
    labels.healing,
    labels.overhealing,
    labels.damageTaken,
    labels.deaths,
    labels.firstDeaths,
    labels.deathsNoDefensive,
    labels.interrupts,
    labels.avoidableHits,
    labels.avoidableDamage
  ]
  const line = (cells: (string | number)[]) => cells.map((c) => csvCell(c, sep)).join(sep)
  return '﻿' + [line(header), ...rows.map(line)].join('\r\n') + '\r\n'
}

/** JSON completo do relatório (o mesmo formato que o app guarda), com a versão do formato */
export function reportJson(report: PullReport | RunReport, kind: 'pull' | 'run', appVersion: string): string {
  return JSON.stringify({ format: 'wowverlay-report', formatVersion: 1, appVersion, kind, report }, null, 2)
}

/** Nome de arquivo seguro no Windows: "wowverlay-<nome>-<data>.<ext>" */
export function exportFileName(name: string, startedAt: number, ext: 'csv' | 'json'): string {
  const safe = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .toLowerCase()
  const d = new Date(startedAt)
  const stamp = Number.isNaN(d.getTime()) ? 'pull' : d.toISOString().slice(0, 16).replace(/[-:T]/g, '')
  return `wowverlay-${safe || 'relatorio'}-${stamp}.${ext}`
}
