import { afterEach, describe, expect, it } from 'vitest'
import type { PullReport } from '../types'
import { buildVerdict } from '../verdict'
import { WIDGET_META } from '../widgets'
import { display, formatPct, localeFromSystem, setLocale, t, tMaybe, tn } from '.'
import { en } from './en'
import { es } from './es'
import { pt } from './pt'

afterEach(() => setLocale('pt-BR'))

/** Todas as chaves (folhas) de um dicionário, em ordem. */
function leaves(o: object, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : leaves(v, `${prefix}${k}.`)))
}
const params = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('i18n', () => {
  it('troca de idioma, parâmetros e plural', () => {
    expect(t('settings.title')).toBe('Configurações')
    setLocale('en')
    expect(t('settings.title')).toBe('Settings')
    expect(tn('discord.deathsCount', 1)).toBe('1 death')
    expect(tn('discord.deathsCount', 3)).toBe('3 deaths')
    setLocale('es')
    expect(t('main.logFound', { file: 'x.txt' })).toBe('Combat log encontrado: x.txt')
    expect(tMaybe('difficulty.999')).toBeNull()
  })

  it('números e marcadores gravados seguem o idioma', () => {
    expect(formatPct(34.25)).toBe('34,3%')
    expect(display('Corpo a corpo')).toBe('Corpo a corpo')
    setLocale('en')
    expect(formatPct(34.25)).toBe('34.3%')
    expect(display('Corpo a corpo')).toBe('Melee')
    expect(display('Fyrakk')).toBe('Fyrakk') // nomes do jogo passam direto
    expect(WIDGET_META.damage.label).toBe('Damage done') // getters traduzem na hora
  })

  it('idioma do sistema: português → pt-BR, espanhol → es, resto → inglês', () => {
    expect(localeFromSystem('pt-BR')).toBe('pt-BR')
    expect(localeFromSystem('pt-PT')).toBe('pt-BR')
    expect(localeFromSystem('es-419')).toBe('es')
    expect(localeFromSystem('de-DE')).toBe('en')
  })

  it('en e es têm as mesmas chaves e os mesmos parâmetros do pt-BR', () => {
    const keys = leaves(pt)
    for (const dict of [en, es]) {
      expect(leaves(dict)).toEqual(keys)
      for (const k of keys) {
        const get = (d: object) => k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], d) as string
        expect(params(get(dict)), k).toEqual(params(get(pt)))
      }
    }
  })

  it('o veredito sai no idioma escolhido', () => {
    const r = {
      id: 'p',
      encounterId: 1,
      encounterName: 'Boss',
      difficultyId: 16,
      groupSize: 20,
      attempt: 1,
      startedAt: 0,
      durationMs: 125000,
      result: 'wipe',
      bossName: 'Boss',
      bossHpPct: 12.5,
      deathCount: 0,
      firstDeath: null,
      topMechanic: null,
      missedInterrupts: 0,
      deaths: [],
      mechanics: [],
      debuffs: [],
      casts: [],
      players: []
    } as PullReport
    setLocale('en')
    expect(buildVerdict(r).headline).toBe('Wipe on Boss at 12.5% after 2:05.')
    setLocale('es')
    expect(buildVerdict(r).headline).toBe('Wipe con Boss al 12,5% a los 2:05.')
  })
})
