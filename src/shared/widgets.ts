import type {
  Appearance,
  AppConfig,
  Column,
  ConfigPatch,
  FightEventKind,
  WidgetConfig,
  WidgetId,
  WidgetPatch
} from './types'
import { isLocale, t, type Key } from './i18n'
import { THEME_IDS } from './themes'
import { WIDGET_IDS } from './types'

export interface WidgetMeta {
  /** Traduzidos na hora do acesso (getters) */
  readonly label: string
  readonly description: string
  kind: 'meter' | 'deaths' | 'spells' | 'events' | 'pull'
  columns: Column[]
  /** Rótulo da coluna "por segundo" (DPS, HPS...) */
  rateLabel?: string
  supportsOnlyMe: boolean
}

function meta(id: WidgetId, rest: Omit<WidgetMeta, 'label' | 'description'>): WidgetMeta {
  return {
    get label() {
      return t(`widgets.${id}.label` as Key)
    },
    get description() {
      return t(`widgets.${id}.description` as Key)
    },
    ...rest
  }
}

export const WIDGET_META: Record<WidgetId, WidgetMeta> = {
  damage: meta('damage', { kind: 'meter', columns: ['total', 'perSecond', 'percent'], rateLabel: 'DPS', supportsOnlyMe: true }),
  healing: meta('healing', { kind: 'meter', columns: ['total', 'perSecond', 'percent'], rateLabel: 'HPS', supportsOnlyMe: true }),
  damageTaken: meta('damageTaken', {
    kind: 'meter',
    columns: ['total', 'perSecond', 'percent'],
    rateLabel: 'DTPS',
    supportsOnlyMe: true
  }),
  interrupts: meta('interrupts', { kind: 'meter', columns: ['total', 'percent'], supportsOnlyMe: true }),
  dispels: meta('dispels', { kind: 'meter', columns: ['total', 'percent'], supportsOnlyMe: true }),
  deaths: meta('deaths', { kind: 'deaths', columns: [], supportsOnlyMe: true }),
  mySpells: meta('mySpells', {
    kind: 'spells',
    columns: ['total', 'perSecond', 'percent', 'crit'],
    rateLabel: 'DPS',
    supportsOnlyMe: false
  }),
  pullSummary: meta('pullSummary', { kind: 'pull', columns: [], supportsOnlyMe: false }),
  fightEvents: meta('fightEvents', { kind: 'events', columns: [], supportsOnlyMe: true })
}

const evt = (k: FightEventKind) => ({
  get tag() {
    return t(`events.${k}.tag` as Key)
  },
  get option() {
    return t(`events.${k}.option` as Key)
  }
})

export const FIGHT_EVENT_LABEL: Record<FightEventKind, { tag: string; option: string }> = {
  pull: evt('pull'),
  lust: evt('lust'),
  bres: evt('bres'),
  raidcd: evt('raidcd'),
  death: evt('death')
}

export const COLUMN_LABEL: Record<Column, string> = {
  get total() {
    return t('columns.total')
  },
  get perSecond() {
    return t('columns.perSecond')
  },
  get percent() {
    return t('columns.percent')
  },
  get crit() {
    return t('columns.crit')
  }
}

export const ROW_OPTIONS = [3, 5, 8, 10, 15, 20]

const cols = (over: Partial<Record<Column, boolean>> = {}): Record<Column, boolean> => ({
  total: true,
  perSecond: true,
  percent: false,
  crit: false,
  ...over
})

const categories = (): Record<FightEventKind, boolean> => ({
  pull: true,
  lust: true,
  bres: true,
  raidcd: true,
  death: true
})

function widget(enabled: boolean, x: number, y: number, maxRows: number, colOver = {}): WidgetConfig {
  return { enabled, x, y, maxRows, onlyMe: false, columns: cols(colOver), categories: categories() }
}

// Foco em análise pós-pull: medidores (que o jogo já tem) vêm desligados.
export const DEFAULT_WIDGETS: Record<WidgetId, WidgetConfig> = {
  pullSummary: widget(true, 40, 200, 5),
  fightEvents: widget(true, 40, 400, 8),
  damage: widget(false, 340, 200, 8),
  healing: widget(false, 640, 200, 8),
  damageTaken: widget(false, 940, 200, 8),
  interrupts: widget(false, 340, 480, 5, { perSecond: false }),
  dispels: widget(false, 640, 480, 5, { perSecond: false }),
  deaths: widget(false, 940, 480, 5),
  mySpells: widget(false, 1240, 200, 8, { percent: true, crit: true })
}

export const DEFAULT_APPEARANCE: Appearance = { scale: 1, opacity: 0.85, theme: 'default' }

const clamp = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback

/** Opções de idade da limpeza de logs, em dias. */
export const LOG_CLEANUP_DAYS = [7, 14, 30, 90]

/** Converte qualquer JSON salvo (inclusive versões antigas) numa config completa e válida. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeConfig(stored: any): AppConfig {
  const widgets = {} as Record<WidgetId, WidgetConfig>
  for (const id of WIDGET_IDS) {
    const def = DEFAULT_WIDGETS[id]
    const s = stored?.widgets?.[id] ?? {}
    widgets[id] = {
      ...def,
      ...s,
      columns: { ...def.columns, ...s.columns },
      categories: { ...def.categories, ...s.categories }
    }
  }
  // v0.1 tinha apenas widgets.dps = { x, y }
  const legacy = stored?.widgets?.dps
  if (legacy && !stored?.widgets?.damage) {
    widgets.damage.x = legacy.x
    widgets.damage.y = legacy.y
    widgets.damage.enabled = true // quem vinha da v0.1 já usava o medidor
  }
  return {
    wowPath: typeof stored?.wowPath === 'string' ? stored.wowPath : null,
    // null = ainda não escolhido (o processo principal usa o idioma do Windows)
    language: isLocale(stored?.language) ? stored.language : null,
    overlayEnabled: typeof stored?.overlayEnabled === 'boolean' ? stored.overlayEnabled : true,
    share: {
      hideNames: stored?.share?.hideNames === true,
      includePrep: stored?.share?.includePrep !== false,
      includeNote: stored?.share?.includeNote !== false
    },
    discordAuto: {
      enabled: stored?.discordAuto?.enabled === true,
      pulls: ['all', 'kills', 'none'].includes(stored?.discordAuto?.pulls) ? stored.discordAuto.pulls : 'all',
      runs: stored?.discordAuto?.runs !== false
    },
    seenNews: Array.isArray(stored?.seenNews)
      ? [...new Set<string>(stored.seenNews.filter((s: unknown) => typeof s === 'string' && s.length <= 40))].slice(-20)
      : [],
    logCleanup: {
      auto: stored?.logCleanup?.auto === true,
      days: LOG_CLEANUP_DAYS.includes(stored?.logCleanup?.days) ? stored.logCleanup.days : 30
    },
    appearance: {
      scale: clamp(stored?.appearance?.scale, 0.7, 1.5, DEFAULT_APPEARANCE.scale),
      opacity: clamp(stored?.appearance?.opacity, 0.3, 1, DEFAULT_APPEARANCE.opacity),
      theme: THEME_IDS.has(stored?.appearance?.theme) ? stored.appearance.theme : DEFAULT_APPEARANCE.theme
    },
    widgets
  }
}

export function applyPatch(cfg: AppConfig, patch: ConfigPatch): AppConfig {
  const widgets = { ...cfg.widgets }
  for (const [id, wp] of Object.entries(patch.widgets ?? {}) as [WidgetId, WidgetPatch | undefined][]) {
    if (!wp || !widgets[id]) continue
    widgets[id] = {
      ...widgets[id],
      ...wp,
      columns: { ...widgets[id].columns, ...wp.columns },
      categories: { ...widgets[id].categories, ...wp.categories }
    }
  }
  return normalizeConfig({
    ...cfg,
    ...('wowPath' in patch ? { wowPath: patch.wowPath } : {}),
    ...('language' in patch ? { language: patch.language } : {}),
    ...(typeof patch.overlayEnabled === 'boolean' ? { overlayEnabled: patch.overlayEnabled } : {}),
    logCleanup: { ...cfg.logCleanup, ...patch.logCleanup },
    share: { ...cfg.share, ...patch.share },
    discordAuto: { ...cfg.discordAuto, ...patch.discordAuto },
    seenNews: patch.seenNews ?? cfg.seenNews,
    appearance: { ...cfg.appearance, ...patch.appearance },
    widgets
  })
}
