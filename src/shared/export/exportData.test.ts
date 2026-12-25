import { describe, expect, it } from 'vitest'
import { death, pull } from '../fixtures/samplePull'
import { csvCell, exportFileName, reportCsv, reportJson, type CsvLabels } from './exportData'

const LABELS: CsvLabels = {
  player: 'Jogador',
  damage: 'Dano',
  healing: 'Cura',
  overhealing: 'Overheal',
  damageTaken: 'Dano recebido',
  deaths: 'Mortes',
  firstDeaths: 'Primeira morte',
  deathsNoDefensive: 'Mortes sem defensivo',
  interrupts: 'Kicks',
  avoidableHits: 'Acertos evitáveis',
  avoidableDamage: 'Dano evitável'
}

describe('exportar CSV', () => {
  it('protege contra fórmulas e escapa separador e aspas', () => {
    expect(csvCell('=HYPERLINK("x")', ';')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvCell('+1', ';')).toBe("'+1")
    expect(csvCell('Ana;Bia', ';')).toBe('"Ana;Bia"')
    expect(csvCell('Ana,Bia', ';')).toBe('Ana,Bia')
    expect(csvCell(-5, ';')).toBe('-5')
  })

  it('uma linha por jogador, do maior dano para o menor, com todos do pull', () => {
    const report = pull({
      deaths: [death(1, 10, 'Caio', 'Escória'), death(2, 20, 'Ana', 'Escória')],
      performance: [
        { guid: 'G-Ana', name: 'Ana', damage: 500, healing: 0, overhealing: 0, damageTaken: 90 },
        { guid: 'G-Bia', name: 'Bia', damage: 900, healing: 300, overhealing: 40, damageTaken: 10 }
      ],
      casts: [
        { spellId: '1', ability: 'Ruptura', caster: 'Fundidor', started: 3, interrupted: 2, completed: 1, interruptible: true, interrupters: [{ guid: 'G-Bia', name: 'Bia', count: 2 }] }
      ]
    })
    const csv = reportCsv(report, 'pull', LABELS, ';')
    expect(csv.startsWith('﻿')).toBe(true)
    const lines = csv.slice(1).trimEnd().split('\r\n')
    expect(lines[0]).toBe('Jogador;Dano;Cura;Overheal;Dano recebido;Mortes;Primeira morte;Mortes sem defensivo;Kicks;Acertos evitáveis;Dano evitável')
    expect(lines).toHaveLength(1 + report.players.length)
    expect(lines[1]).toBe('Bia;900;300;40;10;0;0;0;2;0;0')
    expect(lines[2]).toMatch(/^Ana;500;0;0;90;1;0;1;0;/)
    expect(lines.find((l) => l.startsWith('Caio;'))).toMatch(/^Caio;0;0;0;0;1;1;1;0;/)
  })

  it('inglês usa vírgula', () => {
    expect(reportCsv(pull(), 'pull', LABELS, ',').split('\r\n')[0]).toContain('Jogador,Dano,')
  })
})

describe('exportar JSON e nome do arquivo', () => {
  it('JSON traz o relatório inteiro com a versão do formato', () => {
    const j = JSON.parse(reportJson(pull(), 'pull', '0.1.0'))
    expect(j).toMatchObject({ format: 'wowverlay-report', formatVersion: 1, appVersion: '0.1.0', kind: 'pull', report: { id: 'p1' } })
  })

  it('nome seguro para o Windows', () => {
    expect(exportFileName('Vorgath, o Fundidor-3', Date.UTC(2026, 11, 25, 20, 15), 'csv')).toBe('wowverlay-vorgath-o-fundidor-3-202612252015.csv')
    expect(exportFileName('<>:"/\\|?*', 0, 'json')).toBe('wowverlay-relatorio-197001010000.json')
  })
})
