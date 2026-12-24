// Monta a descrição da release no GitHub a partir dos changelogs (é o texto que o app mostra ao encontrar
// a atualização). Uma seção por idioma, sob "## Português" / "## English" / "## Español": o app exibe só
// a do idioma escolhido. Mesma regra de src/shared/changelog.ts › changelogSection.
//   node scripts/release-notes.mjs 0.0.4 [release-notes.md]   (sem arquivo: imprime)
// O pt-BR (CHANGELOG.md) é obrigatório; sem tradução, en/es repetem o texto em português.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const version = process.argv[2]?.replace(/^v/, '')
const VERSION_RE = /^##\s+v?(\d+\.\d+\.\d+[^\s]*)/

function section(file, v) {
  const url = new URL(`../${file}`, import.meta.url)
  if (!existsSync(url)) return null
  const lines = readFileSync(url, 'utf8').split(/\r?\n/)
  const start = lines.findIndex((l) => VERSION_RE.exec(l.trim())?.[1] === v)
  if (start < 0) return null
  const end = lines.findIndex((l, i) => i > start && VERSION_RE.test(l.trim()))
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim()
}

const pt = version ? section('CHANGELOG.md', version) : null
if (!pt) {
  console.error(`CHANGELOG.md não tem a seção "## ${version ?? '<versão>'} - AAAA-MM-DD". Escreva as novidades antes de lançar.`)
  process.exit(1)
}
const notes =
  [
    ['Português', pt],
    ['English', section('CHANGELOG.en.md', version) ?? pt],
    ['Español', section('CHANGELOG.es.md', version) ?? pt]
  ]
    .map(([title, body]) => `## ${title}\n\n${body}`)
    .join('\n\n') + '\n'

if (process.argv[3]) writeFileSync(process.argv[3], notes)
else process.stdout.write(notes)
