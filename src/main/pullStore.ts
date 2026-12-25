import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { PullReport, RunReport } from '../shared/types'

/** Histórico em %APPDATA%/wow-overlay (sobrevive a reinícios). */
function storePath(name: string): string {
  return join(app.getPath('userData'), name)
}

function load<T>(name: string): T[] {
  try {
    const p = storePath(name)
    if (!existsSync(p)) return []
    const data = JSON.parse(readFileSync(p, 'utf8'))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function save(name: string, data: unknown): void {
  try {
    const p = storePath(name)
    mkdirSync(dirname(p), { recursive: true })
    // grava num temporário e renomeia: não corrompe o histórico se o app fechar no meio
    writeFileSync(`${p}.tmp`, JSON.stringify(data), 'utf8')
    renameSync(`${p}.tmp`, p)
  } catch (e) {
    console.warn(`[wow-overlay] falha ao salvar ${name}`, e)
  }
}

export const loadPulls = () => load<PullReport>('pulls.json')
export const savePulls = (pulls: PullReport[]) => save('pulls.json', pulls)
export const loadRuns = () => load<RunReport>('runs.json')
export const saveRuns = (runs: RunReport[]) => save('runs.json', runs)

/** Nomes das auras do COMBATANT_INFO (o log só traz o ID), acumulados entre sessões. */
export function loadSpellNames(): Record<string, string> {
  try {
    const p = storePath('spellNames.json')
    if (!existsSync(p)) return {}
    const data = JSON.parse(readFileSync(p, 'utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch {
    return {}
  }
}
export const saveSpellNames = (names: Record<string, string>) => save('spellNames.json', names)

/** Notas do raid leader por pull (id → texto) */
export function loadNotes(): Record<string, string> {
  try {
    const p = storePath('notes.json')
    if (!existsSync(p)) return {}
    const data = JSON.parse(readFileSync(p, 'utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch {
    return {}
  }
}
export const saveNotes = (notes: Record<string, string>) => save('notes.json', notes)
