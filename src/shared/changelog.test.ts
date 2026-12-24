import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { changelogSection, inlineParts, parseChangelog } from './changelog'

const MD = `# Changelog

Texto de introdução ignorado.

## 0.0.3 - 2027-01-10

### Novidades
- Item **forte** com \`código\`
  que continua aqui.
Parágrafo solto.

## 0.0.2 - 2026-12-24
- Só um item
`

describe('changelog', () => {
  it('separa versões, grupos, itens e continuações', () => {
    const [a, b] = parseChangelog(MD)
    expect(a).toEqual({
      version: '0.0.3',
      date: '2027-01-10',
      blocks: [
        { kind: 'heading', text: 'Novidades' },
        { kind: 'item', text: 'Item **forte** com `código` que continua aqui.' },
        { kind: 'text', text: 'Parágrafo solto.' }
      ]
    })
    expect(b).toEqual({ version: '0.0.2', date: '2026-12-24', blocks: [{ kind: 'item', text: 'Só um item' }] })
  })

  it('extrai a seção de uma versão para a release', () => {
    expect(changelogSection(MD, '0.0.2')).toBe('- Só um item')
    expect(changelogSection(MD, '0.0.3')).toContain('### Novidades')
    expect(changelogSection(MD, '0.0.3')).not.toContain('0.0.2')
    expect(changelogSection(MD, '9.9.9')).toBeNull()
  })

  it('marca negrito e código', () => {
    expect(inlineParts('a **b** `c` d')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' ' },
      { text: 'c', code: true },
      { text: ' d' }
    ])
  })

  it('o CHANGELOG.md tem a versão do package.json', () => {
    const root = join(__dirname, '..', '..')
    const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    expect(changelogSection(readFileSync(join(root, 'CHANGELOG.md'), 'utf8'), version)).toBeTruthy()
  })
})
