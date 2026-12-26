// Conta WoWverlay (login com Discord) — núcleo sem Electron, para ser testável.
//
// Fluxo (OAuth2 para apps nativos, RFC 8252 + PKCE):
//  1. sobe um servidor HTTP só em 127.0.0.1, numa porta livre, que aceita um único /callback
//  2. abre no navegador: <API>/auth/discord/start?redirect_uri=http://127.0.0.1:<porta>/callback&code_challenge=…
//  3. o navegador volta para o servidor local com ?code=… (ou ?error=…)
//  4. troca o código por tokens provando o code_verifier (sem ele, um código interceptado não serve)
//  5. guarda só o token de renovação (criptografado pelo Windows, ver account.ts); o de acesso fica na memória
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AccountState, AccountSubscription, AccountUser, ApiResult, DiscordWebhookInfo, PlanPrice } from '../shared/types'

export interface StoredSession {
  refreshToken: string
  /** Último perfil conhecido, para mostrar a conta mesmo sem internet */
  user: AccountUser
}

export interface AccountDeps {
  apiUrl: string
  openExternal(url: string): Promise<void>
  loadSession(): StoredSession | null
  saveSession(session: StoredSession | null): void
  /** Página mostrada no navegador ao voltar do Discord */
  callbackPage(ok: boolean): string
  deviceName?: string
  fetch?: typeof fetch
  /** Tempo máximo esperando o usuário no navegador */
  loginTimeoutMs?: number
}

interface TokenResponse {
  access_token: string
  expires_in: number
  refresh_token: string
}

export class AccountError extends Error {
  constructor(
    readonly code: 'cancelled' | 'denied' | 'timeout' | 'network' | 'server' | 'session_expired' | 'billing_cancel_failed',
    message: string = code
  ) {
    super(message)
  }
}

/** A API abriu as contas ao público? Qualquer falha (offline, resposta estranha) conta como não. */
/** O que a API oferece agora (GET /features); null se não respondeu */
export async function fetchFeatures(apiUrl: string, fetchImpl: typeof fetch = globalThis.fetch): Promise<{ accounts: boolean; plans: PlanPrice[]; trialDays: number } | null> {
  try {
    const res = await fetchImpl(`${apiUrl}/features`, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const body = (await res.json()) as { accounts?: unknown; plans?: unknown; trialDays?: unknown }
    const trialDays = Number.isInteger(body.trialDays) && (body.trialDays as number) > 0 && (body.trialDays as number) <= 90 ? (body.trialDays as number) : 0
    return { accounts: body.accounts === true, plans: parsePlans(body.plans), trialDays }
  } catch {
    return null
  }
}

/** Contas abertas ao público? (falha de rede = fechadas) */
export async function accountsOpen(apiUrl: string, fetchImpl: typeof fetch = globalThis.fetch): Promise<boolean> {
  return (await fetchFeatures(apiUrl, fetchImpl))?.accounts === true
}

/** Preços vindos da API; entradas estranhas são descartadas */
export function parsePlans(v: unknown): PlanPrice[] {
  if (!Array.isArray(v)) return []
  return v
    .filter(
      (p): p is PlanPrice =>
        !!p &&
        (p.plan === 'pro' || p.plan === 'guild') &&
        (p.interval === 'month' || p.interval === 'year') &&
        Number.isInteger(p.amount) &&
        p.amount > 0 &&
        typeof p.currency === 'string' &&
        /^[a-z]{3}$/i.test(p.currency)
    )
    .map((p) => ({ plan: p.plan, interval: p.interval, amount: p.amount, currency: p.currency.toLowerCase() }))
}

export function pkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') }
}

/** Valida a assinatura vinda da API (campos estranhos viram null: o cartão cai no texto genérico) */
export function parseSubscription(v: unknown): AccountSubscription | null {
  if (!v || typeof v !== 'object') return null
  const s = v as Record<string, unknown>
  if (typeof s.plan !== 'string' || typeof s.status !== 'string') return null
  const renewsAt = typeof s.renewsAt === 'string' && !Number.isNaN(Date.parse(s.renewsAt)) ? s.renewsAt : null
  return { plan: s.plan.slice(0, 20), status: s.status.slice(0, 30), renewsAt, cancelAtPeriodEnd: s.cancelAtPeriodEnd === true }
}

export class AccountClient {
  private session: StoredSession | null
  private access: { token: string; expiresAt: number } | null = null
  private pending: { server: Server; reject: (e: Error) => void } | null = null
  private refreshing: Promise<string> | null = null
  private status: AccountState['status']
  private error: string | undefined
  private readonly fetch: typeof fetch
  onChange: (state: AccountState) => void = () => {}

  constructor(private readonly deps: AccountDeps) {
    this.fetch = deps.fetch ?? globalThis.fetch
    this.session = deps.loadSession()
    this.status = this.session ? 'signed-in' : 'signed-out'
  }

  state(): AccountState {
    return {
      enabled: true,
      status: this.status,
      user: this.session?.user,
      error: this.error
    }
  }

  private emit(patch: { status?: AccountState['status']; error?: string }) {
    if (patch.status) this.status = patch.status
    this.error = patch.error
    this.onChange(this.state())
  }

  /** Abre o navegador e espera o retorno do Discord. Resolve com a conta logada. */
  async signIn(): Promise<AccountState> {
    this.cancel()
    const { verifier, challenge } = pkcePair()
    this.emit({ status: 'signing-in' })
    try {
      const { code, redirectUri } = await this.waitForCallback(async (redirect) => {
        const q = new URLSearchParams({ redirect_uri: redirect, code_challenge: challenge, code_challenge_method: 'S256' })
        await this.deps.openExternal(`${this.deps.apiUrl}/auth/discord/start?${q}`)
      })
      const tokens = await this.post<TokenResponse>('/auth/token', {
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
        device_name: this.deps.deviceName
      })
      this.setTokens(tokens)
      const user = await this.fetchMe(tokens.access_token)
      this.session = { refreshToken: tokens.refresh_token, user }
      this.deps.saveSession(this.session)
      this.emit({ status: 'signed-in' })
    } catch (e) {
      const err = e instanceof AccountError ? e : new AccountError('network', String(e))
      this.emit({ status: this.session ? 'signed-in' : 'signed-out', error: err.code === 'cancelled' ? undefined : err.code })
    }
    return this.state()
  }

  /** Desiste do login em andamento (fecha o servidor local). */
  cancel(): void {
    if (!this.pending) return
    const { server, reject } = this.pending
    this.pending = null
    server.close()
    reject(new AccountError('cancelled'))
  }

  /** Atualiza o perfil (nome, avatar, plano) a partir da API. Sem internet, mantém o que estava salvo. */
  async refreshProfile(): Promise<AccountState> {
    if (!this.session) return this.state()
    try {
      const user = await this.fetchMe(await this.accessToken())
      this.session = { ...this.session, user }
      this.deps.saveSession(this.session)
      this.emit({})
    } catch (e) {
      if (e instanceof AccountError && e.code === 'session_expired') this.clearLocal('session_expired')
    }
    return this.state()
  }

  async signOut(): Promise<AccountState> {
    const refresh = this.session?.refreshToken
    this.clearLocal()
    // Melhor esforço: mesmo sem internet a sessão já some deste PC
    if (refresh) await this.post('/auth/logout', { refresh_token: refresh }).catch(() => {})
    return this.state()
  }

  /** Apaga a conta no servidor (LGPD) e sai. */
  async deleteAccount(): Promise<AccountState> {
    try {
      const res = await this.authorized('/me', { method: 'DELETE' })
      if (!res.ok && res.status !== 401) {
        // A API não apaga se não conseguir cancelar a assinatura no Stripe
        const body = (await res.json().catch(() => ({}))) as { error?: unknown }
        throw new AccountError(body.error === 'billing_cancel_failed' ? 'billing_cancel_failed' : 'server')
      }
      this.clearLocal()
    } catch (e) {
      const err = e instanceof AccountError ? e : new AccountError('network')
      if (err.code === 'session_expired') this.clearLocal('session_expired')
      else this.emit({ error: err.code })
    }
    return this.state()
  }

  /** Requisição autenticada; renova o token de acesso quando preciso. */
  async authorized(path: string, init: RequestInit = {}): Promise<Response> {
    const call = async (token: string) =>
      this.fetch(`${this.deps.apiUrl}${path}`, {
        ...init,
        headers: { ...init.headers, authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15_000)
      })
    let res = await call(await this.accessToken())
    if (res.status === 401) {
      this.access = null
      res = await call(await this.accessToken())
    }
    return res
  }

  /** Plano pago (assinatura ou cortesia), pelo último perfil conhecido */
  isPaid(): boolean {
    const plan = this.session?.user.plan
    return plan === 'pro' || plan === 'guild'
  }

  /** Abre o checkout do Stripe (assinar) ou o portal do cliente (gerenciar) no navegador. */
  async openBilling(kind: 'checkout' | 'portal', plan: 'pro' | 'guild' = 'pro', interval: 'month' | 'year' = 'month'): Promise<ApiResult> {
    const r = await this.call<{ url: string }>(kind === 'checkout' ? '/billing/checkout' : '/billing/portal', {
      method: 'POST',
      body: JSON.stringify(kind === 'checkout' ? { plan, interval } : {})
    })
    if (!r.ok) return r
    try {
      await this.deps.openExternal(r.value.url)
      return { ok: true, value: null }
    } catch {
      return { ok: false, error: 'server' }
    }
  }

  getDiscordWebhook = (): Promise<ApiResult<DiscordWebhookInfo>> => this.call('/discord/webhook', { method: 'GET' })
  setDiscordWebhook = (url: string): Promise<ApiResult<DiscordWebhookInfo>> =>
    this.call('/discord/webhook', { method: 'PUT', body: JSON.stringify({ url }) })
  removeDiscordWebhook = (): Promise<ApiResult> => this.call('/discord/webhook', { method: 'DELETE' })
  /** Envia o resumo (texto + PNG) ao webhook do usuário, pela API (que confere o plano) */
  postDiscord = (content: string, png?: Buffer): Promise<ApiResult> =>
    this.call('/discord/post', { method: 'POST', body: JSON.stringify({ content, image: png?.toString('base64') }) })

  // ---------- internos ----------

  private async call<T>(path: string, init: RequestInit): Promise<ApiResult<T>> {
    if (!this.session) return { ok: false, error: 'signed_out' }
    try {
      const res = await this.authorized(path, init.body ? { ...init, headers: { 'content-type': 'application/json' } } : init)
      if (res.ok) return { ok: true, value: (res.status === 204 ? null : await res.json()) as T }
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      if (res.status === 401) {
        this.clearLocal('session_expired')
        return { ok: false, error: 'session_expired' }
      }
      return { ok: false, error: typeof body.error === 'string' ? body.error.slice(0, 40) : `http_${res.status}` }
    } catch (e) {
      if (e instanceof AccountError && e.code === 'session_expired') this.clearLocal('session_expired')
      return { ok: false, error: e instanceof AccountError ? e.code : 'network' }
    }
  }

  private clearLocal(error?: string) {
    this.session = null
    this.access = null
    this.deps.saveSession(null)
    this.emit({ status: 'signed-out', error })
  }

  private setTokens(t: TokenResponse) {
    // Renova 60 s antes de expirar
    this.access = { token: t.access_token, expiresAt: Date.now() + (t.expires_in - 60) * 1000 }
  }

  private async accessToken(): Promise<string> {
    if (this.access && this.access.expiresAt > Date.now()) return this.access.token
    if (!this.session) throw new AccountError('session_expired')
    // Uma renovação por vez: o token de renovação é de uso único
    this.refreshing ??= (async () => {
      try {
        const t = await this.post<TokenResponse>('/auth/refresh', { refresh_token: this.session!.refreshToken })
        this.setTokens(t)
        this.session = { ...this.session!, refreshToken: t.refresh_token }
        this.deps.saveSession(this.session)
        return t.access_token
      } finally {
        this.refreshing = null
      }
    })()
    return this.refreshing
  }

  private async fetchMe(token: string): Promise<AccountUser> {
    const res = await this.fetch(`${this.deps.apiUrl}/me`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000)
    })
    if (res.status === 401) throw new AccountError('session_expired')
    if (!res.ok) throw new AccountError('server')
    const me = (await res.json()) as AccountUser
    return {
      id: String(me.id),
      discordUsername: String(me.discordUsername),
      displayName: me.displayName ? String(me.displayName) : null,
      avatarUrl: typeof me.avatarUrl === 'string' && me.avatarUrl.startsWith('https://cdn.discordapp.com/') ? me.avatarUrl : null,
      plan: String(me.plan),
      compUntil: typeof me.compUntil === 'string' ? me.compUntil : null,
      trial: me.trial === true,
      hasBilling: me.hasBilling === true,
      subscription: parseSubscription(me.subscription)
    }
  }

  private async post<T = unknown>(path: string, body: unknown): Promise<T> {
    let res: Response
    try {
      res = await this.fetch(`${this.deps.apiUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000)
      })
    } catch {
      throw new AccountError('network')
    }
    if (res.status === 400 || res.status === 401) throw new AccountError(path === '/auth/refresh' ? 'session_expired' : 'server')
    if (!res.ok) throw new AccountError('server')
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
  }

  /** Servidor local de uso único em 127.0.0.1: devolve o código do primeiro /callback válido. */
  private waitForCallback(open: (redirectUri: string) => Promise<void>): Promise<{ code: string; redirectUri: string }> {
    return new Promise((resolve, reject) => {
      let redirectUri = ''
      const server = createServer((req, res) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1')
        if (req.method !== 'GET' || url.pathname !== '/callback') {
          res.writeHead(404).end()
          return
        }
        const code = url.searchParams.get('code')
        const ok = !!code && /^[A-Za-z0-9_-]{10,200}$/.test(code)
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
          'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'"
        })
        res.end(this.deps.callbackPage(ok))
        finish()
        if (ok) resolve({ code: code!, redirectUri })
        else reject(new AccountError(url.searchParams.get('error') === 'access_denied' ? 'denied' : 'server'))
      })
      const timer = setTimeout(() => {
        finish()
        reject(new AccountError('timeout'))
      }, this.deps.loginTimeoutMs ?? 5 * 60 * 1000)
      const finish = () => {
        clearTimeout(timer)
        if (this.pending?.server === server) this.pending = null
        server.close()
      }
      this.pending = {
        server,
        reject: (e) => {
          clearTimeout(timer)
          reject(e)
        }
      }
      server.on('error', (e) => {
        finish()
        reject(new AccountError('network', e.message))
      })
      // Porta 0 = o sistema escolhe uma livre; só na interface local
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address()
        if (!addr || typeof addr === 'string') return reject(new AccountError('network'))
        redirectUri = `http://127.0.0.1:${addr.port}/callback`
        open(redirectUri).catch((e) => {
          finish()
          reject(new AccountError('network', String(e)))
        })
      })
    })
  }
}
