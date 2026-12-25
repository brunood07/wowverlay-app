import { describe, expect, it } from 'vitest'
import type { AccountClient } from './accountClient'
import { buildDiagnostics, cleanFeedback, sendFeedback, type FeedbackDeps } from './feedback'

const deps = (over: Partial<FeedbackDeps> = {}): FeedbackDeps => ({
  apiUrl: 'https://api.test',
  client: null,
  appVersion: '0.1.0',
  os: 'Windows 11 Home (10.0.26100)',
  locale: 'pt-BR',
  ...over
})

describe('cleanFeedback', () => {
  it('aceita sugestão/bug com texto suficiente e corta o contato', () => {
    expect(cleanFeedback({ kind: 'bug', message: '  o overlay sumiu  ', contact: ' Celyra ' })).toEqual({ kind: 'bug', message: 'o overlay sumiu', contact: 'Celyra', includeDiagnostics: false })
    expect(cleanFeedback({ kind: 'idea', message: 'mostrar o lust', contact: '' })).toEqual({ kind: 'idea', message: 'mostrar o lust', contact: undefined, includeDiagnostics: false })
  })
  it('recusa o resto', () => {
    expect(cleanFeedback({ kind: 'elogio', message: 'muito bom mesmo' })).toBeNull()
    expect(cleanFeedback({ kind: 'bug', message: 'curto' })).toBeNull()
    expect(cleanFeedback({ kind: 'bug', message: 'x'.repeat(4001) })).toBeNull()
    expect(cleanFeedback(null)).toBeNull()
    // pedido sem contato não tem como ser respondido
    expect(cleanFeedback({ kind: 'request', message: 'quero o reembolso' })).toBeNull()
    expect(cleanFeedback({ kind: 'request', message: 'quero o reembolso', contact: 'celyra' })).toMatchObject({ kind: 'request', contact: 'celyra' })
  })
})

describe('sendFeedback', () => {
  it('sem conta: POST direto com versão, sistema e idioma', async () => {
    const calls: { url: string; body: unknown; auth: string | null }[] = []
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get('authorization') })
      return new Response(JSON.stringify({ id: 1 }), { status: 201 })
    }) as unknown as typeof fetch
    expect(await sendFeedback({ kind: 'idea', message: 'mostrar o lust' }, deps({ fetch: fetchImpl }))).toEqual({ ok: true, value: null })
    expect(calls).toEqual([
      { url: 'https://api.test/feedback', auth: null, body: { kind: 'idea', message: 'mostrar o lust', appVersion: '0.1.0', os: 'Windows 11 Home (10.0.26100)', locale: 'pt-BR' } }
    ])
  })

  it('com conta: usa a sessão (o relato fica ligado a ela)', async () => {
    const paths: string[] = []
    const client = {
      state: () => ({ status: 'signed-in' }),
      authorized: async (path: string) => {
        paths.push(path)
        return new Response('{}', { status: 201 })
      }
    } as unknown as AccountClient
    const unused = (async () => {
      throw new Error('não devia usar o fetch anônimo')
    }) as unknown as typeof fetch
    expect((await sendFeedback({ kind: 'bug', message: 'o overlay sumiu' }, deps({ client, fetch: unused }))).ok).toBe(true)
    expect(paths).toEqual(['/feedback'])
  })

  it('traduz limite, erro da API e falta de internet', async () => {
    const reply = (status: number, body = '{}') => (async () => new Response(body, { status })) as unknown as typeof fetch
    const input = { kind: 'bug' as const, message: 'o overlay sumiu' }
    expect(await sendFeedback(input, deps({ fetch: reply(429) }))).toEqual({ ok: false, error: 'rate_limited' })
    expect(await sendFeedback(input, deps({ fetch: reply(400, '{"error":"invalid_request"}') }))).toEqual({ ok: false, error: 'invalid_request' })
    const offline = (async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    expect(await sendFeedback(input, deps({ fetch: offline }))).toEqual({ ok: false, error: 'network' })
  })
})

describe('diagnóstico', () => {
  const base = {
    now: 100_000,
    wowFolderSet: true,
    logsFound: true,
    log: {
      logsDir: String.raw`C:\Users\fulano\WoW\Logs`,
      file: String.raw`C:\Program Files (x86)\World of Warcraft\_retail_\Logs\WoWCombatLog-122524_201500.txt`,
      lastLineAt: 95_000,
      error: String.raw`EPERM: operation not permitted, open 'C:\Users\fulano\AppData\x.txt'`,
      lagMs: 800,
      fileUpdatedAt: 90_000,
      replayProgress: null
    },
    addon: { installed: true, upToDate: false, version: '1.2.0' },
    update: { state: 'none' as const, currentVersion: '0.1.0' },
    pulls: 42,
    runs: 3,
    overlayEnabled: true,
    language: 'pt-BR',
    account: 'entrou (pro)',
    discordAuto: false
  }

  it('resume o estado sem o nome do usuário do Windows', () => {
    const text = buildDiagnostics(base, String.raw`C:\Users\fulano`)
    expect(text).toContain('arquivo: WoWCombatLog-122524_201500.txt')
    expect(text).toContain('última linha lida: 5 s atrás · arquivo cresceu: 10 s atrás · atraso: 800 ms')
    expect(text).toContain('addon: instalado v1.2.0 (desatualizado)')
    expect(text).toContain('pulls salvos: 42 · runs salvas: 3')
    expect(text).toContain(String.raw`erro do leitor: EPERM: operation not permitted, open '~\AppData\x.txt'`)
    expect(text).not.toMatch(/fulano/i)
    // outro usuário no caminho (sem ser a pasta pessoal) também some
    expect(buildDiagnostics({ ...base, log: { ...base.log, error: 'falhou em D:/Users/ciclano/x' } }, '')).toContain('D:/Users/~')
  })

  it('vai junto só quando pedido', async () => {
    const bodies: Record<string, unknown>[] = []
    const fetchImpl = (async (_u: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)))
      return new Response('{}', { status: 201 })
    }) as unknown as typeof fetch
    await sendFeedback({ kind: 'bug', message: 'o overlay sumiu', includeDiagnostics: true }, deps({ fetch: fetchImpl }), 'leitor: ativo')
    await sendFeedback({ kind: 'bug', message: 'o overlay sumiu' }, deps({ fetch: fetchImpl }))
    expect(bodies[0]).toMatchObject({ diagnostics: 'leitor: ativo' })
    expect(bodies[0]).not.toHaveProperty('includeDiagnostics')
    expect(bodies[1]).not.toHaveProperty('diagnostics')
  })
})
