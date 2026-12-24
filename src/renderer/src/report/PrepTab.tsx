import { display, formatPct, t } from '../../../shared/i18n'
import { Rich } from '../Rich'
import type { CSSProperties } from 'react'
import { summarizePrep, type PrepCheck } from '../../../shared/prep'
import { ROLE_ORDER, SPECS } from '../../../shared/specs'
import { themeColor } from '../../../shared/themes'
import type { Combatant } from '../../../shared/types'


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
        <Rich text={t('prep.empty')} />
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
        <PrepStat label={t('prep.noFlask')} list={s.noFlask} />
        <PrepStat label={t('prep.noFood')} list={s.noFood} />
        <PrepStat label={t('prep.noRune')} list={s.noRune} soft />
        <PrepStat label={t('prep.talentChanges')} list={s.talentChanges} soft />
        {s.avgIlvl !== null && (
          <div className="prep-stat">
            <span className="muted small">{t('prep.avgIlvl')}</span>
            <b>{formatPct(s.avgIlvl).replace('%', '')}</b>
          </div>
        )}
      </div>

      {buffs.length > 0 && (
        <p className="small prep-buffs">
          <span className="muted">{t('prep.raidBuffs')}</span>{' '}
          {buffs.map((b) => (
            <span key={b.buff.key} className={`pchip ${b.missing.length ? 'bad' : ''}`} title={b.missing.map((m) => display(m.name)).join(', ')}>
              {b.buff.label} {b.missing.length ? <span>{t('prep.missingIn', { n: b.missing.length })}</span> : <span className="ok">✓</span>}
            </span>
          ))}
        </p>
      )}

      <table className="rtable">
        <thead>
          <tr>
            <th>{t('deaths.col.player')}</th>
            <th>{t('prep.col.spec')}</th>
            <th className="num" title={t('prep.col.ilvlHint')}>
              ilvl
            </th>
            <th>{t('prep.col.flask')}</th>
            <th>{t('prep.col.food')}</th>
            <th>{t('prep.col.rune')}</th>
            <th title={t('prep.col.talentsHint')}>{t('prep.col.talents')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ c, prep }) => {
            const spec = SPECS[c.specId]
            return (
              <tr key={c.guid}>
                <td>
                  <b className="class-name" style={{ '--cc': spec ? themeColor(spec.classId) : 'inherit' } as CSSProperties}>
                    {display(c.name)}
                  </b>
                </td>
                <td className="small">
                  {spec ? (
                    <>
                      {spec.name} <span className="muted">· {t(`roles.${spec.role}`)}</span>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="num">{c.ilvl !== null ? formatPct(c.ilvl).replace('%', '') : '—'}</td>
                <Check c={prep.flask} />
                <Check c={prep.food} />
                <Check c={prep.rune} soft />
                <td>{c.talentsChanged ? <span className="tag">{t('prep.changed')}</span> : <span className="muted">—</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="muted small">{t('prep.note')}</p>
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
    <td>{soft ? <span className="muted">—</span> : <span className="tag bad">{t('prep.missing')}</span>}</td>
  )
}
