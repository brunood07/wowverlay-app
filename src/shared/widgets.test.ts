import { describe, expect, it } from 'vitest'
import { applyPatch, DEFAULT_WIDGETS, normalizeConfig } from './widgets'

describe('config', () => {
  it('migra a config v0.1 (widgets.dps)', () => {
    const c = normalizeConfig({ wowPath: 'D:\\WoW', widgets: { dps: { x: 10, y: 20 } } })
    expect(c.wowPath).toBe('D:\\WoW')
    expect(c.widgets.damage).toMatchObject({ x: 10, y: 20, enabled: true })
    expect(c.widgets.healing).toEqual(DEFAULT_WIDGETS.healing)
  })

  it('aplica patch parcial sem perder colunas e limita a aparência', () => {
    const base = normalizeConfig({})
    const c = applyPatch(base, {
      widgets: { damage: { maxRows: 3, columns: { percent: true } } },
      appearance: { scale: 9 }
    })
    expect(c.widgets.damage.maxRows).toBe(3)
    expect(c.widgets.damage.columns).toEqual({ total: true, perSecond: true, percent: true, crit: false })
    expect(c.appearance.scale).toBe(1.5)
    expect(c.wowPath).toBeNull()
  })
})
