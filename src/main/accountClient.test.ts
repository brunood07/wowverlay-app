import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { AccountClient, accountsOpen, fetchFeatures, parsePlans, parseSubscription, type AccountDeps, type StoredSession } from './accountClient'

const API = 'https://api.test'
const USER = { id: 'u1', discordUsername: 'raidleader', displayName: 'Raid Leader', avatarUrl: 'https://cdn.discordapp.com/avatars/1/a.png', plan: 'free' }

/** API falsa: confere PKCE, gira tokens de renovação e responde /me. */
function fakeApi(opts: { deny?: boolean; cancelFails?: boolean } = {}) {
  let challenge = ''
  let redirect = ''
  let n = 0
  const valid = new Set<string>()
  const access = new Set<string>()
  const calls: string[] = []
  const issue = () => {
    n++
    const r = `refresh-${n}`
    const a = `access-${n}`
    valid.add(r)
    access.add(a)
    return { access_token: a, expires_in: 900, refresh_token: r, token_type: 'Bearer' }
  }
  const json = (status: number, body?: unknown) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    // chamadas ao servidor local do app (o "navegador" voltando) vão para a rede de verdade
    if (url.hostname === '127.0.0.1') return fetch(input, init)
    calls.push(`${init?.method ?? 'GET'} ${url.pathname}`)
    const body = init?.body ? JSON.parse(String(init.body)) : {}
    const auth = new Headers(init?.headers).get('authorization')?.slice(7) ?? ''
    switch (`${init?.method ?? 'GET'} ${url.pathname}`) {
      case 'POST /auth/token': {
        const ok = body.code === 'login-code-123' && body.redirect_uri === redirect &&
          createHash('sha256').update(body.code_verifier).digest('base64url') === challenge
        return ok ? json(200, issue()) : json(400, { error: 'invalid_grant' })
      }
      case 'POST /auth/refresh':
        if (!valid.delete(body.refresh_token)) return json(401, { error: 'invalid_grant' })
        return json(200, issue())
      case 'POST /auth/logout':
        valid.delete(body.refresh_token)
        return json(204)
      case 'GET /me':
        return access.has(auth) ? json(200, USER) : json(401, { error: 'unauthorized' })
      case 'DELETE /me':
        if (opts.cancelFails && access.has(auth)) return json(502, { error: 'billing_cancel_failed' })
        return access.has(auth) ? json(204) : json(401, { error: 'unauthorized' })
    }
    return json(404)
  }) as typeof fetch

  /** "Navegador": abre /auth/discord/start e segue até o retorno no servidor local do app. */
  const openExternal = async (u: string) => {
    const url = new URL(u)
    expect(url.origin + url.pathname).toBe(`${API}/auth/discord/start`)
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    challenge = url.searchParams.get('code_challenge')!
    redirect = url.searchParams.get('redirect_uri')!
    expect(redirect).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/callback$/)
    setTimeout(() => void fetch(`${redirect}?${opts.deny ? 'error=access_denied' : 'code=login-code-123'}`), 10)
  }

  return { fetchImpl, openExternal, calls, expireAccess: () => access.clear() }
}

function makeClient(api: ReturnType<typeof fakeApi>, extra: Partial<AccountDeps> = {}) {
  let stored: StoredSession | null = null
  const client = new AccountClient({
    apiUrl: API,
    fetch: api.fetchImpl,
    openExternal: api.openExternal,
    loadSession: () => stored,
    saveSession: (s) => (stored = s),
    callbackPage: (ok) => (ok ? 'ok' : 'fail'),
    ...extra
  })
  return { client, stored: () => stored }
}

describe('accountsOpen', () => {
  const reply = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch
  it('só abre com accounts === true', async () => {
    expect(await accountsOpen(API, reply({ accounts: true }))).toBe(true)
    expect(await accountsOpen(API, reply({ accounts: false }))).toBe(false)
    expect(await accountsOpen(API, reply({ accounts: 'true' }))).toBe(false)
    expect(await accountsOpen(API, reply({ accounts: true }, 500))).toBe(false)
    expect(await accountsOpen(API, (async () => { throw new Error('offline') }) as unknown as typeof fetch)).toBe(false)
  })
})

describe('preços da API', () => {
  it('aceita só planos e valores válidos', () => {
    expect(
      parsePlans([
        { plan: 'pro', interval: 'month', amount: 990, currency: 'BRL' },
        { plan: 'pro', interval: 'year', amount: 9900, currency: 'brl' },
        { plan: 'ouro', interval: 'month', amount: 1, currency: 'brl' },
        { plan: 'pro', interval: 'month', amount: -5, currency: 'brl' },
        { plan: 'pro', interval: 'month', amount: 990, currency: '<b>' },
        null
      ])
    ).toEqual([
      { plan: 'pro', interval: 'month', amount: 990, currency: 'brl' },
      { plan: 'pro', interval: 'year', amount: 9900, currency: 'brl' }
    ])
    expect(parsePlans('nada')).toEqual([])
  })
  it('fetchFeatures devolve contas e preços; sem resposta = null', async () => {
    const reply = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch
    expect(await fetchFeatures(API, reply({ accounts: true, plans: [{ plan: 'pro', interval: 'month', amount: 990, currency: 'brl' }] }))).toEqual({
      accounts: true,
      plans: [{ plan: 'pro', interval: 'month', amount: 990, currency: 'brl' }],
      trialDays: 0
    })
    // Dias de teste: só inteiros de 1 a 90 (o resto vira 0)
    expect((await fetchFeatures(API, reply({ accounts: true, trialDays: 7 })))?.trialDays).toBe(7)
    expect((await fetchFeatures(API, reply({ accounts: true, trialDays: '7' })))?.trialDays).toBe(0)
    expect((await fetchFeatures(API, reply({ accounts: true, trialDays: 999 })))?.trialDays).toBe(0)
    expect(await fetchFeatures(API, reply({}, 500))).toBeNull()
  })
})

describe('parseSubscription', () => {
  it('aceita a assinatura da API e descarta valores estranhos', () => {
    expect(parseSubscription({ plan: 'pro', status: 'active', renewsAt: '2027-01-25T20:15:56.000Z', cancelAtPeriodEnd: false })).toEqual({
      plan: 'pro', status: 'active', renewsAt: '2027-01-25T20:15:56.000Z', cancelAtPeriodEnd: false
    })
    expect(parseSubscription({ plan: 'pro', status: 'active', renewsAt: 'amanhã', cancelAtPeriodEnd: 'sim' })).toMatchObject({ renewsAt: null, cancelAtPeriodEnd: false })
    expect(parseSubscription(null)).toBeNull()
    expect(parseSubscription({ plan: 1 })).toBeNull()
  })
})

describe('AccountClient', () => {
  it('login completo: navegador → servidor local → tokens → perfil salvo', async () => {
    const api = fakeApi()
    const { client, stored } = makeClient(api)
    const states: string[] = []
    client.onChange = (s) => states.push(s.status)
    const state = await client.signIn()
    expect(state.status).toBe('signed-in')
    expect(state.user?.discordUsername).toBe('raidleader')
    expect(states).toEqual(['signing-in', 'signed-in'])
    expect(stored()?.refreshToken).toBe('refresh-1')
  })

  it('negar no Discord volta deslogado com o erro', async () => {
    const api = fakeApi({ deny: true })
    const { client, stored } = makeClient(api)
    const state = await client.signIn()
    expect(state).toMatchObject({ status: 'signed-out', error: 'denied' })
    expect(stored()).toBeNull()
  })

  it('cancelar fecha o servidor local sem erro', async () => {
    const api = fakeApi()
    const { client } = makeClient(api, { openExternal: async () => {} })
    const p = client.signIn()
    await new Promise((r) => setTimeout(r, 20))
    client.cancel()
    expect(await p).toMatchObject({ status: 'signed-out', error: undefined })
  })

  it('tempo esgotado', async () => {
    const api = fakeApi()
    const { client } = makeClient(api, { openExternal: async () => {}, loginTimeoutMs: 50 })
    expect(await client.signIn()).toMatchObject({ status: 'signed-out', error: 'timeout' })
  })

  it('o servidor local só responde em /callback', async () => {
    const api = fakeApi()
    let redirect = ''
    const { client } = makeClient(api, {
      openExternal: async (u) => {
        redirect = new URL(u).searchParams.get('redirect_uri')!
      }
    })
    const p = client.signIn()
    await new Promise((r) => setTimeout(r, 20))
    const other = await fetch(redirect.replace('/callback', '/outra'))
    expect(other.status).toBe(404)
    client.cancel()
    await p
  })

  it('token de acesso expirado é renovado (e o novo token de renovação é salvo)', async () => {
    const api = fakeApi()
    const { client, stored } = makeClient(api)
    await client.signIn()
    api.expireAccess()
    const res = await client.authorized('/me')
    expect(res.status).toBe(200)
    expect(stored()?.refreshToken).toBe('refresh-2')
    expect(api.calls).toContain('POST /auth/refresh')
  })

  it('renovações simultâneas usam um único pedido (o token é de uso único)', async () => {
    const api = fakeApi()
    const { client } = makeClient(api)
    await client.signIn()
    api.expireAccess()
    const results = await Promise.all([client.authorized('/me'), client.authorized('/me'), client.authorized('/me')])
    expect(results.every((r) => r.status === 200)).toBe(true)
    expect(api.calls.filter((c) => c === 'POST /auth/refresh')).toHaveLength(1)
  })

  it('sessão revogada no servidor: sai localmente com aviso', async () => {
    const api = fakeApi()
    const { client, stored } = makeClient(api)
    await client.signIn()
    await client.signOut() // invalida refresh-1 no servidor
    // simula um PC com a sessão antiga salva
    const old = makeClient(api)
    ;(old.client as unknown as { session: StoredSession }).session = { refreshToken: 'refresh-1', user: USER }
    const state = await old.client.refreshProfile()
    expect(state).toMatchObject({ status: 'signed-out', error: 'session_expired' })
    expect(stored()).toBeNull()
  })

  it('sair apaga a sessão local e avisa o servidor', async () => {
    const api = fakeApi()
    const { client, stored } = makeClient(api)
    await client.signIn()
    expect((await client.signOut()).status).toBe('signed-out')
    expect(stored()).toBeNull()
    expect(api.calls).toContain('POST /auth/logout')
  })

  it('apagar a conta chama DELETE /me e sai', async () => {
    const api = fakeApi()
    const { client, stored } = makeClient(api)
    await client.signIn()
    expect((await client.deleteAccount()).status).toBe('signed-out')
    expect(api.calls).toContain('DELETE /me')
    expect(stored()).toBeNull()
  })

  it('se a API não conseguir cancelar a assinatura, a conta continua (com o aviso certo)', async () => {
    const api = fakeApi({ cancelFails: true })
    const { client, stored } = makeClient(api)
    await client.signIn()
    const state = await client.deleteAccount()
    expect(state).toMatchObject({ status: 'signed-in', error: 'billing_cancel_failed' })
    expect(stored()).not.toBeNull()
  })

  it('avatar fora do CDN do Discord é descartado', async () => {
    const api = fakeApi()
    const orig = api.fetchImpl
    api.fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const res = await orig(input, init)
      if (new URL(String(input)).pathname === '/me' && res.ok) {
        return new Response(JSON.stringify({ ...USER, avatarUrl: 'https://evil.example/x.png' }), { status: 200 })
      }
      return res
    }) as typeof fetch
    const { client } = makeClient(api)
    expect((await client.signIn()).user?.avatarUrl).toBeNull()
  })
})
