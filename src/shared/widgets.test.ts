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

describe('overlayEnabled', () => {
  it('vem ligado por padrão (configs antigas) e respeita o patch', () => {
    const cfg = normalizeConfig({ wowPath: 'C:/WoW' })
    expect(cfg.overlayEnabled).toBe(true)
    const off = applyPatch(cfg, { overlayEnabled: false })
    expect(off.overlayEnabled).toBe(false)
    expect(off.wowPath).toBe('C:/WoW')
    expect(applyPatch(off, { appearance: { scale: 1.2 } }).overlayEnabled).toBe(false)
    expect(normalizeConfig({ overlayEnabled: 'x' }).overlayEnabled).toBe(true)
  })
})

describe('seenNews (avisos de novidade fechados)', () => {
  it('começa vazio, guarda o que foi fechado e ignora lixo', () => {
    const base = normalizeConfig({})
    expect(base.seenNews).toEqual([])
    expect(applyPatch(base, { seenNews: ['pro-launch'] }).seenNews).toEqual(['pro-launch'])
    expect(normalizeConfig({ seenNews: ['a', 'a', 7, 'x'.repeat(50), 'b'] }).seenNews).toEqual(['a', 'b'])
    // outro patch não apaga o que já foi visto
    expect(applyPatch(applyPatch(base, { seenNews: ['pro-launch'] }), { overlayEnabled: false }).seenNews).toEqual(['pro-launch'])
  })
})
