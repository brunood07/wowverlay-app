import type { CSSProperties } from 'react'
import { summarizePrep, type PrepCheck } from '../../../shared/prep'
import { ROLE_ORDER, SPECS } from '../../../shared/specs'
import { themeColor } from '../../../shared/themes'
import type { Combatant } from '../../../shared/types'

const ROLE_LABEL = { tank: 'Tanque', healer: 'Cura', dps: 'Dano' }

export function prepIssues(combatants: Combatant[] | undefined): number {
  if (!combatants?.length) return 0
  const s = summarizePrep(combatants)
  return s.noFlask.length + s.noFood.length
}

/** Preparação no início do pull (COMBATANT_INFO): especialização, item level, consumíveis e buffs. */
export function PrepTab({ combatants }: { combatants: Combatant[] | undefined }) {
  if (!combatants?.length) {
    return (
      <p className="muted">
        Sem dados de preparação neste pull. Eles vêm do <code>COMBATANT_INFO</code>, que o WoW grava no início de cada
        encontro (pulls registrados a partir da versão 0.0.3, com o log avançado ligado).
      </p>
    )
  }
  const s = summarizePrep(combatants)
  const rows = [...s.players].sort(
    (a, b) =>
      ROLE_ORDER[SPECS[a.c.specId]?.role ?? 'dps'] - ROLE_ORDER[SPECS[b.c.specId]?.role ?? 'dps'] ||
      a.c.name.localeCompare(b.c.name)
  )
  const buffs = s.buffs.filter((b) => b.available)

  return (
    <>
      <div className="prep-summary">
        <PrepStat label="Sem flask" list={s.noFlask} />
        <PrepStat label="Sem comida" list={s.noFood} />
        <PrepStat label="Sem runa" list={s.noRune} soft />
        <PrepStat label="Trocaram talentos" list={s.talentChanges} soft />
        {s.avgIlvl !== null && (
          <div className="prep-stat">
            <span className="muted small">Item level médio</span>
            <b>{String(s.avgIlvl).replace('.', ',')}</b>
          </div>
        )}
      </div>

      {buffs.length > 0 && (
        <p className="small prep-buffs">
          <span className="muted">Buffs de raide:</span>{' '}
          {buffs.map((b) => (
            <span key={b.buff.key} className={`pchip ${b.missing.length ? 'bad' : ''}`} title={b.missing.map((m) => m.name).join(', ')}>
              {b.buff.label} {b.missing.length ? <span>faltando em {b.missing.length}</span> : <span className="ok">✓</span>}
            </span>
          ))}
        </p>
      )}

      <table className="rtable">
        <thead>
          <tr>
            <th>Jogador</th>
            <th>Especialização</th>
            <th className="num" title="Item level médio do equipamento, como gravado no log">
              ilvl
            </th>
            <th>Flask</th>
            <th>Comida</th>
            <th>Runa</th>
            <th title="Talentos diferentes do pull anterior">Talentos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ c, prep }) => {
            const spec = SPECS[c.specId]
            return (
              <tr key={c.guid}>
                <td>
                  <b className="class-name" style={{ '--cc': spec ? themeColor(spec.classId) : 'inherit' } as CSSProperties}>
                    {c.name}
                  </b>
                </td>
                <td className="small">
                  {spec ? (
                    <>
                      {spec.name} <span className="muted">· {ROLE_LABEL[spec.role]}</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="num">{c.ilvl !== null ? String(c.ilvl).replace('.', ',') : '—'}</td>
                <Check c={prep.flask} />
                <Check c={prep.food} />
                <Check c={prep.rune} soft />
                <td>{c.talentsChanged ? <span className="tag">trocou</span> : <span className="muted">—</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="muted small">
        Consumíveis são reconhecidos pelo nome da aura (o log grava só o ID no início do pull; o nome vem de outros
        eventos e fica salvo entre sessões). Uma flask tomada antes de o log começar pode aparecer como ausente até o app
        ver o nome dela uma vez. O item level é o do item, sem a escala de timewalking ou de conteúdo antigo.
      </p>
    </>
  )
}

function PrepStat({ label, list, soft }: { label: string; list: Combatant[]; soft?: boolean }) {
  return (
    <div className="prep-stat" title={list.map((c) => c.name).join(', ')}>
      <span className="muted small">{label}</span>
      <b className={list.length && !soft ? 'bad-text' : ''}>{list.length}</b>
    </div>
  )
}

function Check({ c, soft }: { c: PrepCheck; soft?: boolean }) {
  return c.ok ? (
    <td className="small" title={c.name}>
      <span className="ok">✓</span> <span className="muted prep-name">{c.name}</span>
    </td>
  ) : (
    <td>{soft ? <span className="muted">—</span> : <span className="tag bad">sem</span>}</td>
  )
}
