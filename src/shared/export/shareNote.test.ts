import { describe, expect, it } from 'vitest'
import { pull } from '../fixtures/samplePull'
import { pullText } from './discordText'
import { applyShareOptions, replaceNames, shareText, type ShareData } from './shareData'

const opts = { hideNames: false, includePrep: false, includeNote: true }
const data = (note: string | null): ShareData => ({ kind: 'pull', report: pull(), attempts: [], best: null, note })

describe('nota no resumo compartilhado', () => {
  it('entra numa linha só, depois do veredito', () => {
    const text = pullText(pull(), [], opts, 'estratégia B\ntank trocou em 40%')
    expect(text).toContain('✎ estratégia B / tank trocou em 40%')
    expect(pullText(pull(), [], opts, null)).not.toContain('✎')
  })

  it('"Incluir a nota" desligado tira a nota', () => {
    expect(shareText(applyShareOptions(data('estratégia B'), { ...opts, includeNote: false }), opts)).not.toContain('✎')
    expect(shareText(applyShareOptions(data('estratégia B'), opts), opts)).toContain('✎ estratégia B')
  })

  it('"Ocultar nomes" troca os jogadores dentro da nota também', () => {
    const out = applyShareOptions(data('Ana pegou a Webs; bia e Caio trocaram'), { ...opts, hideNames: true })
    expect(out.kind === 'pull' && out.note).not.toMatch(/\bAna\b|\bbia\b|\bCaio\b/)
  })

  it('troca só palavras inteiras, com acentos', () => {
    const aliases = new Map([['Ana', 'DPS 1'], ['Élio', 'Cura 1']])
    expect(replaceNames('Ana e Banana; élio caiu (Élio!)', aliases)).toBe('DPS 1 e Banana; Cura 1 caiu (Cura 1!)')
    expect(replaceNames('sem nomes', new Map())).toBe('sem nomes')
  })
})
