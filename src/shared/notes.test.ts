import { describe, expect, it } from 'vitest'
import { cleanNote, NOTE_MAX, pruneNotes, setNote } from './notes'

describe('notas do pull', () => {
  it('limpa o texto e limita o tamanho', () => {
    expect(cleanNote('  estratégia B \r\n tank trocou  ')).toBe('estratégia B \n tank trocou')
    expect(cleanNote('x'.repeat(NOTE_MAX + 10))).toHaveLength(NOTE_MAX)
    expect(cleanNote(42)).toBeNull()
  })
  it('texto vazio apaga; não altera o original', () => {
    const a = { p1: 'B' }
    expect(setNote(a, 'p2', 'C')).toEqual({ p1: 'B', p2: 'C' })
    expect(setNote(a, 'p1', '')).toEqual({})
    expect(a).toEqual({ p1: 'B' })
  })
  it('esquece notas de pulls que saíram do histórico', () => {
    expect(pruneNotes({ p1: 'B', p9: 'velho', p2: '' }, ['p1', 'p2'])).toEqual({ p1: 'B' })
  })
})
