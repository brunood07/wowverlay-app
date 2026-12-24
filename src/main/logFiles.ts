// Limpeza dos combat logs antigos. O WoW cria um arquivo por sessão e nunca apaga nada, então a pasta
// Logs cresce sem limite (raides passam fácil de 1 GB por noite). Os arquivos vão para a Lixeira,
// não são apagados direto. O histórico do app (pulls.json/runs.json) não depende deles.
import { shell } from 'electron'
import { promises as fsp } from 'node:fs'
import { join } from 'node:path'
import type { LogsCleanupResult, LogsInfo } from '../shared/types'

const LOG_FILE_RE = /^WoWCombatLog.*\.txt$/i
/** Arquivos mexidos há menos que isso nunca entram (sessão atual, logs que o jogo ainda pode abrir). */
const KEEP_RECENT_MS = 24 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

interface LogFile {
  path: string
  size: number
  mtimeMs: number
}

async function listLogs(logsDir: string): Promise<LogFile[]> {
  let names: string[]
  try {
    names = await fsp.readdir(logsDir)
  } catch {
    return []
  }
  const out: LogFile[] = []
  for (const name of names) {
    if (!LOG_FILE_RE.test(name)) continue
    const path = join(logsDir, name)
    try {
      const st = await fsp.stat(path)
      if (st.isFile()) out.push({ path, size: st.size, mtimeMs: st.mtimeMs })
    } catch {
      // removido no meio da leitura
    }
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs)
}

/** Arquivos que a limpeza de `days` dias levaria: nunca o mais recente, o que está sendo lido nem os das últimas 24 h. */
function candidates(files: LogFile[], days: number, protect: string | null, now = Date.now()): LogFile[] {
  const newest = files[0]?.path
  const limit = Math.max(days * DAY_MS, KEEP_RECENT_MS)
  return files.filter(
    (f) => f.path !== newest && f.path !== protect && now - f.mtimeMs > limit
  )
}

export async function logsInfo(logsDir: string, days: number, protect: string | null): Promise<LogsInfo> {
  const files = await listLogs(logsDir)
  const old = candidates(files, days, protect)
  return {
    files: files.length,
    totalBytes: files.reduce((s, f) => s + f.size, 0),
    oldFiles: old.length,
    oldBytes: old.reduce((s, f) => s + f.size, 0),
    days
  }
}

export async function cleanupLogs(logsDir: string, days: number, protect: string | null): Promise<LogsCleanupResult> {
  const old = candidates(await listLogs(logsDir), days, protect)
  let removed = 0
  let bytes = 0
  let failed = 0
  for (const f of old) {
    try {
      await shell.trashItem(f.path)
      removed++
      bytes += f.size
    } catch {
      failed++ // aberto por outro programa, sem permissão etc.
    }
  }
  return { removed, bytes, failed }
}
