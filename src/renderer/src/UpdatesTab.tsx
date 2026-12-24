import changelogMd from '../../../CHANGELOG.md?raw'
import { inlineParts, parseChangelog, type NoteBlock } from '../../shared/changelog'
import type { UpdateStatus } from '../../shared/types'
import { formatAgo } from './format'

/** Changelog embutido no app (versão instalada e anteriores). */
const CHANGELOG = parseChangelog(changelogMd)

export function UpdatesTab({ status }: { status: UpdateStatus | null }) {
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
            title={`Novidades da ${incoming.version}`}
            date={incoming.releaseDate?.slice(0, 10) ?? null}
            badge={incoming.state === 'ready' ? 'pronta para instalar' : 'baixando'}
          />
          {incoming.releaseNotes ? (
            <NoteList blocks={htmlToBlocks(incoming.releaseNotes)} />
          ) : (
            <p className="muted small">Esta versão não trouxe notas.</p>
          )}
        </section>
      )}

      {installed && (
        <section className="card changelog-card">
          <ReleaseHeader title={`Novidades da ${installed.version}`} date={installed.date} badge="instalada" />
          <NoteList blocks={installed.blocks} />
        </section>
      )}

      {older.length > 0 && (
        <section className="card changelog-card">
          <h2>Versões anteriores</h2>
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
  const checked = s.checkedAt ? ` · verificado ${formatAgo(Date.now() - s.checkedAt)}` : ''
  const text: Record<UpdateStatus['state'], string> = {
    disabled: 'A atualização automática só funciona no app instalado.',
    idle: 'Verificação automática ativa: ao abrir o app e a cada 4 horas.',
    checking: 'Procurando atualizações…',
    none: `Você está na versão mais recente${checked}.`,
    downloading: `Baixando a versão ${s.version} (${s.percent ?? 0}%)…`,
    ready: `Versão ${s.version} baixada. Ela é instalada ao fechar o app, ou agora pelo botão.`,
    error: `Não foi possível verificar${checked}: ${s.message ?? 'erro desconhecido'}`
  }
  const canCheck = s.state === 'idle' || s.state === 'none' || s.state === 'error'

  return (
    <section className="card">
      <h2>
        Atualizações <span className="muted small">versão instalada {s.currentVersion}</span>
      </h2>
      <div className="addon-row">
        <p className={s.state === 'error' ? 'error' : s.state === 'ready' ? 'ok' : 'muted small'} style={{ margin: 0 }}>
          {text[s.state]}
        </p>
        {s.state === 'ready' ? (
          <button className="primary" onClick={() => void window.api.installUpdate()}>
            Reiniciar e atualizar
          </button>
        ) : (
          s.state !== 'disabled' && (
            <button disabled={!canCheck} onClick={() => void window.api.checkForUpdates()}>
              {s.state === 'checking' ? 'Verificando…' : 'Verificar agora'}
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
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })
}
