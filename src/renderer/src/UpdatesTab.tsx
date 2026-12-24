import changelogEn from '../../../CHANGELOG.en.md?raw'
import changelogEs from '../../../CHANGELOG.es.md?raw'
import changelogPt from '../../../CHANGELOG.md?raw'
import { inlineParts, parseChangelog, type ChangelogEntry, type NoteBlock } from '../../shared/changelog'
import { getLocale, intlTag, LOCALES, t, type Locale } from '../../shared/i18n'
import type { UpdateStatus } from '../../shared/types'
import { formatAgo } from './format'

/**
 * Changelog embutido no app (versão instalada e anteriores). O pt-BR é a referência: uma versão sem
 * tradução no idioma atual aparece em português.
 */
const SOURCES: Record<Locale, string> = { 'pt-BR': changelogPt, en: changelogEn, es: changelogEs }
function localizedChangelog(): ChangelogEntry[] {
  const local = new Map(parseChangelog(SOURCES[getLocale()]).map((e) => [e.version, e]))
  return parseChangelog(changelogPt).map((e) => local.get(e.version) ?? e)
}

export function UpdatesTab({ status }: { status: UpdateStatus | null }) {
  const CHANGELOG = localizedChangelog()
  const current = status?.currentVersion
  const installed = CHANGELOG.find((e) => e.version === current) ?? CHANGELOG[0]
  const older = CHANGELOG.filter((e) => e !== installed && compareVersions(e.version, installed?.version ?? '0') < 0)
  const incoming = status && (status.state === 'downloading' || status.state === 'ready') ? status : null

  return (
    <>
      {status && <UpdateCard status={status} />}

      {incoming && (
        <section className="card changelog-card incoming">
          <ReleaseHeader
            title={t('updates.whatsNew', { v: incoming.version ?? '' })}
            date={incoming.releaseDate?.slice(0, 10) ?? null}
            badge={incoming.state === 'ready' ? t('updates.badgeReady') : t('updates.badgeDownloading')}
          />
          {incoming.releaseNotes ? (
            <NoteList blocks={htmlToBlocks(incoming.releaseNotes)} />
          ) : (
            <p className="muted small">{t('updates.noNotes')}</p>
          )}
        </section>
      )}

      {installed && (
        <section className="card changelog-card">
          <ReleaseHeader title={t('updates.whatsNew', { v: installed.version })} date={installed.date} badge={t('updates.badgeInstalled')} />
          <NoteList blocks={installed.blocks} />
        </section>
      )}

      {older.length > 0 && (
        <section className="card changelog-card">
          <h2>{t('updates.older')}</h2>
          {older.map((e) => (
            <details key={e.version} className="changelog-older">
              <summary>
                <b>{e.version}</b> {e.date && <span className="muted small">{formatDate(e.date)}</span>}
              </summary>
              <NoteList blocks={e.blocks} />
            </details>
          ))}
        </section>
      )}
    </>
  )
}

function UpdateCard({ status: s }: { status: UpdateStatus }) {
  const checked = s.checkedAt ? t('updates.checked', { ago: formatAgo(Date.now() - s.checkedAt) }) : ''
  const text: Record<UpdateStatus['state'], string> = {
    disabled: t('updates.state.disabled'),
    idle: t('updates.state.idle'),
    checking: t('updates.state.checking'),
    none: t('updates.state.none', { checked }),
    downloading: t('updates.state.downloading', { v: s.version ?? '', pct: s.percent ?? 0 }),
    ready: t('updates.state.ready', { v: s.version ?? '' }),
    error: t('updates.state.error', { checked, message: s.message ?? t('updates.unknownError') })
  }
  const canCheck = s.state === 'idle' || s.state === 'none' || s.state === 'error'

  return (
    <section className="card">
      <h2>
        {t('updates.title')} <span className="muted small">{t('updates.installedVersion', { v: s.currentVersion })}</span>
      </h2>
      <div className="addon-row">
        <p className={s.state === 'error' ? 'error' : s.state === 'ready' ? 'ok' : 'muted small'} style={{ margin: 0 }}>
          {text[s.state]}
        </p>
        {s.state === 'ready' ? (
          <button className="primary" onClick={() => void window.api.installUpdate()}>
            {t('updates.restart')}
          </button>
        ) : (
          s.state !== 'disabled' && (
            <button disabled={!canCheck} onClick={() => void window.api.checkForUpdates()}>
              {s.state === 'checking' ? t('updates.checking') : t('updates.checkNow')}
            </button>
          )
        )}
      </div>
      {s.state === 'downloading' && (
        <div className="update-progress" aria-hidden>
          <span style={{ width: `${s.percent ?? 0}%` }} />
        </div>
      )}
    </section>
  )
}

function ReleaseHeader({ title, date, badge }: { title: string; date: string | null; badge: string }) {
  return (
    <div className="changelog-head">
      <h2>{title}</h2>
      <span className="changelog-badge">{badge}</span>
      {date && <span className="muted small">{formatDate(date)}</span>}
    </div>
  )
}

function NoteList({ blocks }: { blocks: NoteBlock[] }) {
  // Agrupa itens seguidos numa mesma lista
  const groups: (NoteBlock | NoteBlock[])[] = []
  for (const b of blocks) {
    const last = groups[groups.length - 1]
    if (b.kind === 'item' && Array.isArray(last)) last.push(b)
    else groups.push(b.kind === 'item' ? [b] : b)
  }
  return (
    <div className="changelog-notes">
      {groups.map((g, i) =>
        Array.isArray(g) ? (
          <ul key={i}>
            {g.map((b, j) => (
              <li key={j}>
                <Inline text={b.text} />
              </li>
            ))}
          </ul>
        ) : g.kind === 'heading' ? (
          <h3 key={i}>{g.text}</h3>
        ) : (
          <p key={i}>
            <Inline text={g.text} />
          </p>
        )
      )}
    </div>
  )
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((p, i) =>
        p.bold ? <b key={i}>{p.text}</b> : p.code ? <code key={i}>{p.text}</code> : <span key={i}>{p.text}</span>
      )}
    </>
  )
}

/**
 * Notas da release vêm do GitHub em HTML. Só o texto é aproveitado (títulos, itens e parágrafos);
 * nada do HTML é inserido na página. Negrito e código voltam como **x** e `x`.
 */
function htmlToBlocks(html: string): NoteBlock[] {
  return pickLanguage(htmlToAllBlocks(html))
}

/**
 * A descrição da release traz as três línguas, cada uma sob um título "## Português" / "## English" / "## Español".
 * Fica só a parte do idioma atual (ou tudo, se a release não tiver essas seções).
 */
function pickLanguage(blocks: NoteBlock[]): NoteBlock[] {
  const key = (l: { label: string }) => l.label.split(' ')[0].toLowerCase()
  const isLang = (b: NoteBlock) => b.kind === 'heading' && LOCALES.some((l) => key(l) === b.text.toLowerCase())
  if (!blocks.some(isLang)) return blocks
  const section = (label: string) => {
    const start = blocks.findIndex((b) => isLang(b) && b.text.toLowerCase() === label)
    if (start < 0) return null
    const end = blocks.findIndex((b, i) => i > start && isLang(b))
    return blocks.slice(start + 1, end < 0 ? undefined : end)
  }
  return section(key(LOCALES.find((l) => l.id === getLocale())!)) ?? section(key(LOCALES[0])) ?? blocks
}

function htmlToAllBlocks(html: string): NoteBlock[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = (el: Element): string => {
    let out = ''
    el.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? ''
      else if (n instanceof Element) {
        const inner = text(n)
        out += n.tagName === 'STRONG' || n.tagName === 'B' ? `**${inner}**` : n.tagName === 'CODE' ? `\`${inner}\`` : inner
      }
    })
    return out.replace(/\s+/g, ' ').trim()
  }
  const blocks: NoteBlock[] = []
  doc.body.querySelectorAll('h1, h2, h3, h4, li, p').forEach((el) => {
    if (el.tagName === 'P' && el.closest('li')) return
    const t = text(el)
    if (!t) return
    blocks.push({ kind: el.tagName === 'LI' ? 'item' : el.tagName === 'P' ? 'text' : 'heading', text: t })
  })
  // Sem marcação (texto puro): uma linha por bloco
  if (blocks.length === 0) {
    for (const line of (doc.body.textContent ?? '').split(/\n+/)) if (line.trim()) blocks.push({ kind: 'text', text: line.trim() })
  }
  return blocks
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0)
  return 0
}

function formatDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(intlTag(), { day: 'numeric', month: 'long', year: 'numeric' })
}
