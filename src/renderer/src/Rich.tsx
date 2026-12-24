import { Fragment } from 'react'

/**
 * Texto traduzido com marcação simples, para a frase inteira ficar no dicionário:
 * **negrito**, `código` e [[Tecla]] (vira <kbd>).
 */
export function Rich({ text }: { text: string }) {
  const out: JSX.Element[] = []
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[\[([^\]]+)\]\]/g
  let last = 0
  let i = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(<Fragment key={i++}>{text.slice(last, m.index)}</Fragment>)
    if (m[1] !== undefined) out.push(<b key={i++}>{m[1]}</b>)
    else if (m[2] !== undefined) out.push(<code key={i++}>{m[2]}</code>)
    else out.push(<kbd key={i++}>{m[3]}</kbd>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>)
  return <>{out}</>
}
