import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { AppConfig, ConfigPatch } from '../shared/types'
import { applyPatch, normalizeConfig } from '../shared/widgets'

let cache: AppConfig | null = null

function configPath(): string {
  return join(app.getPath('userData'), 'config.json')
}

export function loadConfig(): AppConfig {
  if (cache) return cache
  let stored: unknown = {}
  try {
    if (existsSync(configPath())) stored = JSON.parse(readFileSync(configPath(), 'utf8'))
  } catch {
    // config corrompida: volta ao padrão
  }
  cache = normalizeConfig(stored)
  return cache
}

export function updateConfig(patch: ConfigPatch): AppConfig {
  const next = applyPatch(loadConfig(), patch)
  mkdirSync(dirname(configPath()), { recursive: true })
  writeFileSync(configPath(), JSON.stringify(next, null, 2), 'utf8')
  cache = next
  return next
}
