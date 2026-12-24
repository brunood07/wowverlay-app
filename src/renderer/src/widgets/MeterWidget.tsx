import { display, t } from '../../../shared/i18n'
import type { ActorStats, CombatSnapshot, LogStatus, WidgetConfig } from '../../../shared/types'
import { WIDGET_META } from '../../../shared/widgets'
import { formatNumber, formatPercent } from '../format'
import { EmptyState, Panel, panelWidth, StatTable } from './Panel'

export type MeterId = 'damage' | 'healing' | 'damageTaken' | 'interrupts' | 'dispels'

const VALUE: Record<MeterId, (a: ActorStats) => number> = {
  damage: (a) => a.damage,
  healing: (a) => a.healing,
  damageTaken: (a) => a.damageTaken,
  interrupts: (a) => a.interrupts,
  dispels: (a) => a.dispels
}

export const METER_COLOR: Record<MeterId, string> = {
  damage: 'rgba(91, 141, 239, 0.4)',
  healing: 'rgba(76, 203, 125, 0.4)',
  damageTaken: 'rgba(255, 107, 107, 0.4)',
  interrupts: 'rgba(176, 132, 255, 0.4)',
  dispels: 'rgba(64, 200, 210, 0.4)'
}

interface Props {
  id: MeterId
  cfg: WidgetConfig
  snapshot: CombatSnapshot | null
  status: LogStatus | null
}

export function MeterWidget({ id, cfg, snapshot, status }: Props) {
  const meta = WIDGET_META[id]
  const isCount = !meta.rateLabel
  const secs = (snapshot?.segment?.durationMs ?? 1000) / 1000

  const all = (snapshot?.actors ?? [])
    .map((a) => ({ a, v: VALUE[id](a) }))
    .filter((x) => x.v > 0)
    .sort((x, y) => y.v - x.v)
  const total = all.reduce((s, x) => s + x.v, 0)
  const shown = (cfg.onlyMe ? all.filter((x) => x.a.isMe) : all).slice(0, cfg.maxRows)

  const cols = meta.columns.filter((c) => cfg.columns[c])
  const headers = cols.map((c) =>
    c === 'total' ? (isCount ? t('overlay.count') : t('columns.total')) : c === 'perSecond' ? (meta.rateLabel ?? '/s') : '%'
  )
  const rows = shown.map(({ a, v }) => ({
    key: a.guid,
    label: display(a.name),
    isMe: a.isMe,
    barValue: v,
    cells: cols.map((c) =>
      c === 'total'
        ? isCount
          ? String(v)
          : formatNumber(v)
        : c === 'perSecond'
          ? formatNumber(v / secs)
          : formatPercent(v / total)
    )
  }))

  const footer =
    !isCount && !cfg.onlyMe && all.length > 1 ? t('overlay.groupRate', { value: formatNumber(total / secs), rate: meta.rateLabel ?? '' }) : null

  return (
    <Panel title={meta.label} snapshot={snapshot} width={panelWidth(cols.length)} footer={footer}>
      {rows.length === 0 ? (
        <EmptyState
          status={status}
          fallback={snapshot?.segment ? t('overlay.nothingYet') : t('overlay.waitingCombat')}
        />
      ) : (
        <StatTable headers={headers} rows={rows} barMax={all[0]?.v ?? 1} color={METER_COLOR[id]} />
      )}
    </Panel>
  )
}
