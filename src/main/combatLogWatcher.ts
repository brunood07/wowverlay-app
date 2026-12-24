import { EventEmitter } from 'node:events'
import { promises as fsp } from 'node:fs'
import { join } from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { parseTimestamp } from '../shared/combatLog'
import type { LogStatus } from '../shared/types'

const LOG_FILE_RE = /^WoWCombatLog.*\.txt$/i
const POLL_MS = 100
const RESCAN_MS = 3000
const MAX_CHUNK = 4 * 1024 * 1024
/** Limite da releitura ao abrir (logs de raide passam fácil de centenas de MB). */
const REPLAY_MAX_BYTES = 200 * 1024 * 1024

/** Retorna o combat log mais recente da pasta Logs, ou null. */
export async function findLatestLog(logsDir: string): Promise<string | null> {
  let entries: string[]
  try {
    entries = await fsp.readdir(logsDir)
  } catch {
    return null
  }
  let best: { path: string; mtime: number } | null = null
  for (const name of entries) {
    if (!LOG_FILE_RE.test(name)) continue
    const path = join(logsDir, name)
    try {
      const st = await fsp.stat(path)
      if (!best || st.mtimeMs > best.mtime) best = { path, mtime: st.mtimeMs }
    } catch {
      // arquivo removido no meio da leitura
    }
  }
  return best?.path ?? null
}

/**
 * Acompanha o combat log como um "tail -f": lê apenas os bytes novos
 * e emite 'lines' (string[]) com as linhas completas.
 */
export class CombatLogWatcher extends EventEmitter {
  private file: string | null = null
  private offset = 0
  private remainder = ''
  private decoder = new StringDecoder('utf8')
  private timer: NodeJS.Timeout | null = null
  private lastRescan = 0
  private firstScanDone = false
  private busy = false
  private lastLineAt: number | null = null
  private lagMs: number | null = null
  private fileUpdatedAt: number | null = null
  private lastSize = 0
  private error: string | null = null
  /** Releitura do histórico do arquivo atual ao abrir o app: [início, fim) em bytes. */
  private replay: { from: number; until: number } | null = null

  constructor(
    private readonly logsDir: string,
    /** Ao abrir, relê o arquivo atual desde o início (até REPLAY_MAX_BYTES) para reconstruir pulls/runs. */
    private readonly replayOnStart = true
  ) {
    super()
  }

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => void this.poll(), POLL_MS)
    void this.poll()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  status(): LogStatus {
    return {
      logsDir: this.logsDir,
      file: this.file,
      lastLineAt: this.lastLineAt,
      error: this.error,
      lagMs: this.lagMs,
      fileUpdatedAt: this.fileUpdatedAt,
      replayProgress: this.replay
        ? Math.min(1, (this.offset - this.replay.from) / Math.max(1, this.replay.until - this.replay.from))
        : null
    }
  }

  get msSinceLastLine(): number {
    return this.lastLineAt === null ? Infinity : Date.now() - this.lastLineAt
  }

  private switchTo(file: string | null, fromEnd: boolean, size: number): void {
    this.file = file
    this.offset = fromEnd ? size : 0
    this.remainder = ''
    this.decoder = new StringDecoder('utf8')
  }

  private async poll(): Promise<void> {
    if (this.busy) return
    this.busy = true
    try {
      const now = Date.now()
      if (!this.file || now - this.lastRescan > RESCAN_MS) {
        this.lastRescan = now
        const latest = await findLatestLog(this.logsDir)
        if (latest !== this.file) {
          // Ao abrir o app: relê o histórico do arquivo atual (reconstrói pulls/runs já feitos,
          // inclusive uma dungeon em andamento) ou, se desativado, começa do fim.
          // Um arquivo novo criado depois (novo /combatlog) é lido desde o início.
          const st = latest ? await fsp.stat(latest) : null
          const size = st?.size ?? 0
          if (!this.firstScanDone && this.replayOnStart && size > 0) {
            const from = Math.max(0, size - REPLAY_MAX_BYTES)
            this.switchTo(latest, false, 0)
            this.offset = from
            this.replay = { from, until: size }
          } else {
            this.switchTo(latest, !this.firstScanDone, size)
          }
          this.lastSize = size
          this.fileUpdatedAt = st?.mtimeMs ?? null
        }
        this.firstScanDone = true
      }
      if (!this.file) {
        this.error = null
        return
      }

      const st = await fsp.stat(this.file)
      if (st.size < this.offset) this.switchTo(this.file, false, 0) // arquivo truncado/recriado
      if (st.size > this.lastSize) {
        this.fileUpdatedAt = Date.now() // o WoW escreveu algo novo
        this.lastSize = st.size
      }
      if (st.size > this.offset) {
        const len = Math.min(st.size - this.offset, MAX_CHUNK)
        const fh = await fsp.open(this.file, 'r')
        try {
          const buf = Buffer.alloc(len)
          const { bytesRead } = await fh.read(buf, 0, len, this.offset)
          this.offset += bytesRead
          this.consume(this.decoder.write(buf.subarray(0, bytesRead)))
        } finally {
          await fh.close()
        }
      }
      this.error = null
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e)
    } finally {
      this.busy = false
    }
  }

  private consume(text: string): void {
    const lines = (this.remainder + text).split(/\r?\n/)
    this.remainder = lines.pop() ?? ''
    const complete = lines.filter((l) => l.length > 0)
    const replaying = this.replay !== null
    if (this.replay && this.offset >= this.replay.until) this.replay = null
    if (complete.length > 0) {
      this.lastLineAt = Date.now()
      if (!replaying) this.lagMs = measureLag(complete[complete.length - 1])
      this.emit('lines', complete, replaying)
    }
  }
}

/**
 * Atraso entre o horário escrito na linha e agora. O log usa a hora local do PC,
 * e parseTimestamp devolve esses campos como se fossem UTC; comparamos do mesmo jeito.
 */
function measureLag(line: string): number | null {
  const now = new Date()
  const t = parseTimestamp(line.slice(0, line.indexOf('  ')), now.getFullYear())
  if (t === null) return null
  const nowAsLogTime = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  )
  return Math.max(0, nowAsLogTime - t)
}
