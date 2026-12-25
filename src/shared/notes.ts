// Notas do raid leader por pull ("estratégia B", "tank trocou em 40%"). Ficam só no PC (notes.json).
export const NOTE_MAX = 500

export type Notes = Record<string, string>

/** Texto da nota: sem espaços nas pontas, no máximo NOTE_MAX; vazio = apagar */
export function cleanNote(v: unknown): string | null {
  if (typeof v !== 'string') return null
  return v.replace(/\r\n?/g, '\n').trim().slice(0, NOTE_MAX)
}

/** Aplica uma nota (texto vazio remove) sem mexer no objeto original */
export function setNote(notes: Notes, pullId: string, text: string): Notes {
  const next = { ...notes }
  if (text) next[pullId] = text
  else delete next[pullId]
  return next
}

/** Descarta notas de pulls que não existem mais no histórico */
export function pruneNotes(notes: Notes, validIds: Iterable<string>): Notes {
  const keep = new Set(validIds)
  return Object.fromEntries(Object.entries(notes).filter(([id, text]) => keep.has(id) && typeof text === 'string' && text))
}
