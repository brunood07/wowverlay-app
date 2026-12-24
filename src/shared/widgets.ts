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
import { THEME_IDS } from './themes'
import { WIDGET_IDS } from './types'

export interface WidgetMeta {
  label: string
  description: string
  kind: 'meter' | 'deaths' | 'spells' | 'events' | 'pull'
  columns: Column[]
  /** Rótulo da coluna "por segundo" (DPS, HPS...) */
  rateLabel?: string
  supportsOnlyMe: boolean
}

export const WIDGET_META: Record<WidgetId, WidgetMeta> = {
  damage: {
    label: 'Dano causado',
    description: 'Dano total e DPS de cada jogador do grupo.',
    kind: 'meter',
    columns: ['total', 'perSecond', 'percent'],
    rateLabel: 'DPS',
    supportsOnlyMe: true
  },
  healing: {
    label: 'Cura',
    description: 'Cura efetiva (sem overheal) somada a escudos absorvidos.',
    kind: 'meter',
    columns: ['total', 'perSecond', 'percent'],
    rateLabel: 'HPS',
    supportsOnlyMe: true
  },
  damageTaken: {
    label: 'Dano recebido',
    description: 'Quanto dano cada jogador tomou de inimigos e do ambiente.',
    kind: 'meter',
    columns: ['total', 'perSecond', 'percent'],
    rateLabel: 'DTPS',
    supportsOnlyMe: true
  },
  interrupts: {
    label: 'Interrupções',
    description: 'Quantas magias cada jogador interrompeu.',
    kind: 'meter',
    columns: ['total', 'percent'],
    supportsOnlyMe: true
  },
  dispels: {
    label: 'Dispels',
    description: 'Dispels e roubos de magia de cada jogador.',
    kind: 'meter',
    columns: ['total', 'percent'],
    supportsOnlyMe: true
  },
  deaths: {
    label: 'Mortes',
    description: 'Mortes da sessão (não somem ao trocar de combate): quem, onde, quando e o que matou.',
    kind: 'deaths',
    columns: [],
    supportsOnlyMe: true
  },
  mySpells: {
    label: 'Minhas habilidades',
    description: 'Dano por habilidade do seu personagem (incluindo pets), com % de crítico.',
    kind: 'spells',
    columns: ['total', 'perSecond', 'percent', 'crit'],
    rateLabel: 'DPS',
    supportsOnlyMe: false
  },
  pullSummary: {
    label: 'Resumo do pull',
    description:
      'Ao fim de cada pull de chefe: wipe/kill, % de vida do chefe comparado à melhor tentativa e o "por que wipou?" em até 3 frases (1ª morte, mecânica que mais matou, kicks perdidos). Detalhes no Relatório de pulls.',
    kind: 'pull',
    columns: [],
    supportsOnlyMe: false
  },
  fightEvents: {
    label: 'Eventos da luta',
    description: 'Linha do tempo: quem puxou, Bloodlust/Heroísmo, ressurreições em combate, CDs de raide e mortes.',
    kind: 'events',
    columns: [],
    supportsOnlyMe: true
  }
}

export const FIGHT_EVENT_LABEL: Record<FightEventKind, { tag: string; option: string }> = {
  pull: { tag: 'Pull', option: 'Quem puxou' },
  lust: { tag: 'Lust', option: 'Bloodlust / Heroísmo' },
  bres: { tag: 'B-res', option: 'Ressurreição em combate' },
  raidcd: { tag: 'CD', option: 'CDs de raide' },
  death: { tag: 'Morte', option: 'Mortes' }
}

export const COLUMN_LABEL: Record<Column, string> = {
  total: 'Total',
  perSecond: 'Por segundo',
  percent: '% do total',
  crit: '% crítico'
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

/** Converte qualquer JSON salvo (inclusive versões antigas) numa config completa e válida. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
/** Opções de idade da limpeza de logs, em dias. */
export const LOG_CLEANUP_DAYS = [7, 14, 30, 90]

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
    overlayEnabled: typeof stored?.overlayEnabled === 'boolean' ? stored.overlayEnabled : true,
    share: {
      hideNames: stored?.share?.hideNames === true,
      includePrep: stored?.share?.includePrep !== false
    },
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
    ...(typeof patch.overlayEnabled === 'boolean' ? { overlayEnabled: patch.overlayEnabled } : {}),
    logCleanup: { ...cfg.logCleanup, ...patch.logCleanup },
    share: { ...cfg.share, ...patch.share },
    appearance: { ...cfg.appearance, ...patch.appearance },
    widgets
  })
}
