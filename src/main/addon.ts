import { app } from 'electron'
import { cpSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AddonStatus } from '../shared/types'

export const ADDON_NAME = 'WowOverlayLogger'

/** Pasta do addon empacotada com o app (dev: raiz do projeto; instalado: resources/). */
function bundledAddonDir(): string {
  return app.isPackaged ? join(process.resourcesPath, 'addon', ADDON_NAME) : join(app.getAppPath(), 'addon', ADDON_NAME)
}

function installedAddonDir(retailDir: string): string {
  return join(retailDir, 'Interface', 'AddOns', ADDON_NAME)
}

function tocVersion(dir: string): string | null {
  try {
    const m = /^## Version:\s*(.+)$/m.exec(readFileSync(join(dir, `${ADDON_NAME}.toc`), 'utf8'))
    return m ? m[1].trim() : null
  } catch {
    return null
  }
}

export function addonStatus(retailDir: string): AddonStatus {
  const dir = installedAddonDir(retailDir)
  const installedVersion = existsSync(dir) ? tocVersion(dir) : null
  const bundledVersion = tocVersion(bundledAddonDir())
  return {
    installed: installedVersion !== null,
    upToDate: installedVersion !== null && installedVersion === bundledVersion,
    version: installedVersion
  }
}

export function installAddon(retailDir: string): { ok: boolean; message: string; status: AddonStatus } {
  try {
    cpSync(bundledAddonDir(), installedAddonDir(retailDir), { recursive: true, force: true })
    return {
      ok: true,
      message: 'Addon instalado. No jogo, dê /reload (ou relogue) para carregá-lo.',
      status: addonStatus(retailDir)
    }
  } catch (e) {
    return {
      ok: false,
      message: `Não foi possível instalar: ${e instanceof Error ? e.message : String(e)}`,
      status: addonStatus(retailDir)
    }
  }
}
