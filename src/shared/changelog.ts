// Changelog em blocos simples para exibir no app: vem do CHANGELOG.md (embutido no app) ou das
// notas da release do GitHub (HTML, convertido no renderer).

export type NoteBlock = { kind: 'heading' | 'item' | 'text'; text: string }

export interface ChangelogEntry {
  version: string
  date: string | null
  blocks: NoteBlock[]
}

const VERSION_RE = /^##\s+v?(\d+\.\d+\.\d+[^\s]*)(?:\s+[-–—]\s+(\S+))?/

/** Lê o CHANGELOG.md: seções "## 1.2.3 - AAAA-MM-DD", grupos "###", itens "-"/"*" e parágrafos. */
export function parseChangelog(md: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = []
  let current: ChangelogEntry | null = null
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim()
    const v = VERSION_RE.exec(line)
    if (v) {
      current = { version: v[1]!, date: v[2] ?? null, blocks: [] }
      entries.push(current)
      continue
    }
    if (!current || !line) continue
    if (line.startsWith('### ')) current.blocks.push({ kind: 'heading', text: line.slice(4).trim() })
    else if (/^[-*]\s+/.test(line)) current.blocks.push({ kind: 'item', text: line.replace(/^[-*]\s+/, '') })
    else {
      // Continuação de um item quebrado em várias linhas
      const last = current.blocks[current.blocks.length - 1]
      if (last && raw.startsWith('  ')) last.text += ` ${line}`
      else current.blocks.push({ kind: 'text', text: line })
    }
  }
  return entries
}

/** Seção de uma versão em Markdown (corpo da release no GitHub). */
export function changelogSection(md: string, version: string): string | null {
  const lines = md.split(/\r?\n/)
  const start = lines.findIndex((l) => VERSION_RE.exec(l.trim())?.[1] === version)
  if (start < 0) return null
  const end = lines.findIndex((l, i) => i > start && VERSION_RE.test(l.trim()))
  return lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join('\n')
    .trim()
}

export type InlinePart = { text: string; bold?: boolean; code?: boolean }

/** **negrito** e `código` dentro de um texto. */
export function inlineParts(text: string): InlinePart[] {
  const parts: InlinePart[] = []
  const re = /\*\*([^*]+)\*\*|`([^`]+)`/g
  let last = 0
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) })
    parts.push(m[1] !== undefined ? { text: m[1], bold: true } : { text: m[2]!, code: true })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
