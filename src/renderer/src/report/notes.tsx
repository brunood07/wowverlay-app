import { useEffect, useRef, useState } from 'react'
import { t } from '../../../shared/i18n'
import { NOTE_MAX } from '../../../shared/notes'

/** Notas de todos os pulls (atualiza quando outra janela muda) */
export function useNotes(): Record<string, string> {
  const [notes, setNotes] = useState<Record<string, string>>({})
  useEffect(() => {
    void window.api.getNotes().then(setNotes)
    return window.api.onNotesChanged(setNotes)
  }, [])
  return notes
}

/** Campo de nota do pull: salva sozinho ao parar de digitar e ao sair do campo. */
export function NoteField({ pullId, note }: { pullId: string; note: string }) {
  const [text, setText] = useState(note)
  const [saved, setSaved] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const last = useRef(note)

  // Trocou de pull (ou a nota mudou em outra janela): mostra a gravada
  useEffect(() => {
    setText(note)
    last.current = note
    setSaved(true)
  }, [pullId, note])

  const save = (value: string) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (value.trim() === last.current.trim()) return setSaved(true)
    last.current = value.trim()
    void window.api.setNote(pullId, value).then(() => setSaved(true))
  }

  return (
    <div className="pull-note">
      <textarea
        rows={text.includes('\n') ? 3 : 1}
        maxLength={NOTE_MAX}
        placeholder={t('notes.placeholder')}
        aria-label={t('notes.label')}
        value={text}
        onChange={(e) => {
          const v = e.target.value
          setText(v)
          setSaved(false)
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => save(v), 800)
        }}
        onBlur={() => save(text)}
      />
      {!saved && <span className="muted small pull-note-status">{t('notes.saving')}</span>}
    </div>
  )
}
