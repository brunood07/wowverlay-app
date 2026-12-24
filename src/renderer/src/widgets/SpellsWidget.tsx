import { t } from '../../../shared/i18n'
import type { CombatSnapshot, LogStatus, WidgetConfig } from '../../../shared/types'
import { WIDGET_META } from '../../../shared/widgets'
import { formatNumber, formatPercent } from '../format'
import { EmptyState, Panel, panelWidth, StatTable } from './Panel'

const HEADER = {
  get total() {
    return t('columns.total')
  },
  perSecond: 'DPS',
  percent: '%',
  crit: 'Crit'
}

interface Props {
  cfg: WidgetConfig
  snapshot: CombatSnapshot | null
  status: LogStatus | null
}

export function SpellsWidget({ cfg, snapshot, status }: Props) {
  const meta = WIDGET_META.mySpells
  const secs = (snapshot?.segment?.durationMs ?? 1000) / 1000
  const spells = snapshot?.mySpells ?? []
  const total = spells.reduce((s, x) => s + x.damage, 0)
  const cols = meta.columns.filter((c) => cfg.columns[c])

  const rows = spells.slice(0, cfg.maxRows).map((s) => ({
    key: s.key,
    label: s.name,
    isMe: false,
    barValue: s.damage,
    cells: cols.map((c) => {
      switch (c) {
        case 'total':
          return formatNumber(s.damage)
        case 'perSecond':
          return formatNumber(s.damage / secs)
        case 'percent':
          return formatPercent(s.damage / total)
        case 'crit':
          return formatPercent(s.hits ? s.crits / s.hits : 0)
      }
    })
  }))

  return (
    <Panel title={meta.label} snapshot={snapshot} width={panelWidth(cols.length) + 30}>
      {rows.length === 0 ? (
        <EmptyState status={status} fallback={t('overlay.waitingDamage')} />
      ) : (
        <StatTable
          headers={cols.map((c) => HEADER[c])}
          rows={rows}
          barMax={spells[0]?.damage ?? 1}
          color="color-mix(in srgb, var(--accent) 35%, transparent)"
        />
      )}
    </Panel>
  )
}
