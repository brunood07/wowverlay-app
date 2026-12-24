import { t } from '../shared/i18n'
import { existsSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { WowValidation } from '../shared/types'
import { addonStatus } from './addon'
import { findLatestLog } from './combatLogWatcher'

export const DEFAULT_WOW_PATH = 'C:\\Program Files (x86)\\World of Warcraft'

/** Aceita tanto a pasta "World of Warcraft" quanto a "_retail_" diretamente. */
export function resolveRetailDir(path: string): string {
  return basename(path).toLowerCase() === '_retail_' ? path : join(path, '_retail_')
}

export async function validateWowPath(path: string): Promise<WowValidation> {
  const retailDir = resolveRetailDir(path)
  const isDir = existsSync(retailDir) && statSync(retailDir).isDirectory()
  if (!isDir) {
    return {
      ok: false,
      retailDir: null,
      logsDir: null,
      latestLog: null,
      message: t('main.noRetail'),
      addon: null
    }
  }
  const logsDir = join(retailDir, 'Logs')
  const latestLog = await findLatestLog(logsDir)
  return {
    ok: true,
    retailDir,
    logsDir,
    latestLog,
    message: latestLog
      ? t('main.logFound', { file: basename(latestLog) })
      : t('main.noLogYet'),
    addon: addonStatus(retailDir)
  }
}
