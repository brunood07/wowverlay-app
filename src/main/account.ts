// Conta WoWverlay no app: liga o AccountClient ao Electron (navegador, safeStorage, IPC).
import { app, safeStorage, shell } from 'electron'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { t } from '../shared/i18n'
import type { AccountState, PlanPrice } from '../shared/types'
import { AccountClient, fetchFeatures, type StoredSession } from './accountClient'

/**
 * As contas aparecem quando a API diz que estão abertas (GET /features → accounts: true).
 * Para testar antes, rode com WOWVERLAY_API_URL=<endereço da API> (liga sem perguntar).
 */
const PRODUCTION_API = 'https://api.wowverlay.brunolabs.tech'
const OVERRIDE = process.env.WOWVERLAY_API_URL?.replace(/\/+$/, '')
const apiUrl = OVERRIDE || PRODUCTION_API
/** Enquanto fechadas, pergunta de novo a cada 30 min (o app costuma ficar aberto a noite toda) */
const RECHECK_MS = 30 * 60 * 1000
const ALLOWED_EXTERNAL = (url: string): boolean =>
  url.startsWith(`${apiUrl}/auth/discord/start?`) || url.startsWith('https://checkout.stripe.com/') || url.startsWith('https://billing.stripe.com/')

const SESSION_FILE = (): string => join(app.getPath('userData'), 'account.bin')

/** Sessão salva criptografada pelo Windows (DPAPI): só este usuário, neste PC, consegue ler. */
function loadSession(): StoredSession | null {
  try {
    if (!safeStorage.isEncryptionAvailable() || !existsSync(SESSION_FILE())) return null
    const s = JSON.parse(safeStorage.decryptString(readFileSync(SESSION_FILE()))) as StoredSession
    return typeof s.refreshToken === 'string' && s.user ? s : null
  } catch {
    return null
  }
}

function saveSession(session: StoredSession | null): void {
  try {
    if (!session) {
      rmSync(SESSION_FILE(), { force: true })
      return
    }
    // Sem criptografia disponível, a sessão vale só enquanto o app estiver aberto
    if (!safeStorage.isEncryptionAvailable()) return
    writeFileSync(SESSION_FILE(), safeStorage.encryptString(JSON.stringify(session)), { mode: 0o600 })
  } catch (e) {
    console.warn('[wow-overlay] Falha ao salvar a sessao', e)
  }
}

const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function callbackPage(ok: boolean): string {
  const title = escapeHtml(t(ok ? 'account.browser.okTitle' : 'account.browser.failTitle'))
  const text = escapeHtml(t(ok ? 'account.browser.okText' : 'account.browser.failText'))
  return `<!doctype html><html><head><meta charset="utf-8"><title>WoWverlay</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f1218;color:#e8eaf0;font:16px system-ui,sans-serif}
main{max-width:420px;padding:32px;text-align:center}h1{font-size:22px;margin:0 0 8px;color:${ok ? '#f7931e' : '#ff8a80'}}p{color:#9aa3b2;margin:0}</style>
</head><body><main><h1>${title}</h1><p>${text}</p></main></body></html>`
}

let client: AccountClient | null = null
/** Preços oferecidos pela API (atualizados ao ligar as contas e a cada atualização do perfil) */
let plans: PlanPrice[] = []
/** Dias de Pro grátis para conta nova (0 = sem teste) */
let trialDays = 0
let notify: ((state: AccountState) => void) | null = null

async function loadPlans(): Promise<void> {
  const f = await fetchFeatures(apiUrl)
  if (!f) return
  const changed = JSON.stringify(f.plans) !== JSON.stringify(plans) || f.trialDays !== trialDays
  plans = f.plans
  trialDays = f.trialDays
  if (changed && client) notify?.(accountState())
}

/**
 * Liga as contas se: há API de teste (WOWVERLAY_API_URL), já existe sessão salva neste PC,
 * ou a API diz que estão abertas. Senão, pergunta de novo mais tarde. `onChange` avisa as janelas.
 */
export function initAccount(onChange: (state: AccountState) => void): void {
  if (OVERRIDE || existsSync(SESSION_FILE())) {
    enable(onChange)
    return
  }
  const check = async () => {
    if (client) return
    const f = await fetchFeatures(apiUrl)
    if (f?.accounts) {
      plans = f.plans
      trialDays = f.trialDays
      enable(onChange)
      onChange(accountState())
    } else setTimeout(() => void check(), RECHECK_MS).unref()
  }
  void check()
}

function enable(onChange: (state: AccountState) => void): void {
  client = new AccountClient({
    apiUrl,
    // Só estes endereços saem daqui para o navegador: o login da nossa API e as páginas do Stripe
    openExternal: (url) => (ALLOWED_EXTERNAL(url) ? shell.openExternal(url) : Promise.reject(new Error('url'))),
    loadSession,
    saveSession,
    callbackPage,
    deviceName: hostname().slice(0, 80)
  })
  notify = onChange
  client.onChange = (s) => onChange({ ...s, plans, trialDays })
  void loadPlans()
  // Atualiza nome/avatar/plano em segundo plano
  void client.refreshProfile()
}

const DISABLED: AccountState = { enabled: false, status: 'signed-out' }

/** Endereço da API (produção, ou o de teste em WOWVERLAY_API_URL) */
export const accountApiUrl = (): string => apiUrl
export const accountState = (): AccountState => (client ? { ...client.state(), plans, trialDays } : DISABLED)
const withPlans = (s: AccountState): AccountState => ({ ...s, plans, trialDays })
export const accountSignIn = (): Promise<AccountState> => client?.signIn().then(withPlans) ?? Promise.resolve(DISABLED)
export const accountCancel = (): void => client?.cancel()
export const accountSignOut = (): Promise<AccountState> => client?.signOut().then(withPlans) ?? Promise.resolve(DISABLED)
export const accountClient = (): AccountClient | null => client
export const accountRefresh = async (): Promise<AccountState> => {
  if (!client) return DISABLED
  void loadPlans()
  return withPlans(await client.refreshProfile())
}
export const accountDelete = (): Promise<AccountState> => client?.deleteAccount().then(withPlans) ?? Promise.resolve(DISABLED)
