import { describe, expect, it } from 'vitest'
import type { AccountClient } from './accountClient'
import { cleanFeedback, sendFeedback, type FeedbackDeps } from './feedback'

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
    expect(cleanFeedback({ kind: 'bug', message: '  o overlay sumiu  ', contact: ' Celyra ' })).toEqual({ kind: 'bug', message: 'o overlay sumiu', contact: 'Celyra' })
    expect(cleanFeedback({ kind: 'idea', message: 'mostrar o lust', contact: '' })).toEqual({ kind: 'idea', message: 'mostrar o lust', contact: undefined })
  })
  it('recusa o resto', () => {
    expect(cleanFeedback({ kind: 'elogio', message: 'muito bom mesmo' })).toBeNull()
    expect(cleanFeedback({ kind: 'bug', message: 'curto' })).toBeNull()
    expect(cleanFeedback({ kind: 'bug', message: 'x'.repeat(4001) })).toBeNull()
    expect(cleanFeedback(null)).toBeNull()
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
