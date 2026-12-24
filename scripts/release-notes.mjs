// Imprime a seção de uma versão do CHANGELOG.md (corpo da release no GitHub, que o app mostra
// ao encontrar a atualização). Mesma regra de src/shared/changelog.ts › changelogSection.
//   node scripts/release-notes.mjs 0.0.2 [release-notes.md]   (sem arquivo: imprime)
import { readFileSync, writeFileSync } from 'node:fs'

const version = process.argv[2]?.replace(/^v/, '')
const VERSION_RE = /^##\s+v?(\d+\.\d+\.\d+[^\s]*)/
const lines = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').split(/\r?\n/)
const start = lines.findIndex((l) => VERSION_RE.exec(l.trim())?.[1] === version)
if (!version || start < 0) {
  console.error(`CHANGELOG.md não tem a seção "## ${version ?? '<versão>'} - AAAA-MM-DD". Escreva as novidades antes de lançar.`)
  process.exit(1)
}
const end = lines.findIndex((l, i) => i > start && VERSION_RE.test(l.trim()))
const notes = lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim() + '\n'
if (process.argv[3]) writeFileSync(process.argv[3], notes)
else process.stdout.write(notes)
