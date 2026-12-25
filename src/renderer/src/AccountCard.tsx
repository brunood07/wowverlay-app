import { useEffect, useState } from 'react'
import { formatDate, t, tMaybe } from '../../shared/i18n'
import { apiError } from './DiscordCard'
import type { AccountState, AccountUser } from '../../shared/types'

/** O plano Guilda ainda não tem os recursos próprios (painel do RL etc.): fica fora da venda até lá */
const GUILD_OPEN = false

/** Linha do plano pago: renovação, fim (cancelada), pagamento pendente ou cortesia */
function planLine(user: AccountUser): string {
  const sub = user.subscription
  if (sub) {
    const plan = sub.plan === 'guild' ? t('account.plan.guild') : t('account.plan.pro')
    if (sub.status === 'past_due') return t('account.pastDue', { plan })
    if (sub.renewsAt) return t(sub.cancelAtPeriodEnd ? 'account.ends' : 'account.renews', { plan, date: formatDate(sub.renewsAt) })
  }
  return user.compUntil ? t('account.compUntil', { date: formatDate(user.compUntil) }) : t('account.thanks')
}

/** Conta WoWverlay (login com Discord). Só aparece quando as contas estão ativas. */
export function AccountCard() {
  const [account, setAccount] = useState<AccountState | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)

  useEffect(() => {
    void window.api.getAccount().then(setAccount)
    const off = window.api.onAccountChanged(setAccount)
    // Voltou do navegador (checkout/portal)? Atualiza o plano (no máximo a cada 20 s)
    let lastRefresh = 0
    const onFocus = () => {
      if (Date.now() - lastRefresh < 20_000) return
      lastRefresh = Date.now()
      void window.api.refreshAccount()
    }
    window.addEventListener('focus', onFocus)
    return () => {
      off()
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const billing = async (kind: 'checkout' | 'portal', plan?: 'pro' | 'guild') => {
    setBillingError(null)
    setBusy(true)
    const r = await window.api.openBilling(kind, plan)
    setBusy(false)
    if (!r.ok) setBillingError(apiError(r.error))
  }

  if (!account?.enabled) return null

  const run = async (action: () => Promise<AccountState>) => {
    setBusy(true)
    try {
      setAccount(await action())
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  const user = account.user
  const error = account.error ? tMaybe(`account.errors.${account.error}`) : null

  return (
    <section className="card account-card">
      <h2>{t('account.title')}</h2>

      {account.status === 'signed-in' && user ? (
        <>
          <div className="account-row">
            {user.avatarUrl ? (
              <img className="account-avatar" src={user.avatarUrl} alt="" width={40} height={40} referrerPolicy="no-referrer" />
            ) : (
              <span className="account-avatar placeholder">{(user.displayName ?? user.discordUsername).slice(0, 1).toUpperCase()}</span>
            )}
            <div className="account-who">
              <strong>{user.displayName ?? user.discordUsername}</strong>
              <span className="muted small">@{user.discordUsername}</span>
            </div>
            <span className="pro-badge">{tMaybe(`account.plan.${user.plan}`) ?? user.plan}</span>
            <div className="account-actions">
              <button disabled={busy} onClick={() => void run(() => window.api.signOut())}>
                {t('account.signOut')}
              </button>
              {!confirmDelete && (
                <button className="link danger" disabled={busy} onClick={() => setConfirmDelete(true)}>
                  {t('account.delete')}
                </button>
              )}
            </div>
          </div>
          <div className="account-plan">
            {user.plan === 'free' ? (
              <>
                <span className="muted small">{t('account.freeHint')}</span>
                <div className="account-actions">
                  <button className="primary" disabled={busy} onClick={() => void billing('checkout', 'pro')}>
                    {t('account.subscribePro')}
                  </button>
                  {GUILD_OPEN && (
                    <button disabled={busy} onClick={() => void billing('checkout', 'guild')}>
                      {t('account.subscribeGuild')}
                    </button>
                  )}
                  <button className="link" onClick={() => void window.api.openPro()}>
                    {t('account.seePlans')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className={`small ${user.subscription?.status === 'past_due' ? 'error' : 'muted'}`}>{planLine(user)}</span>
                {user.hasBilling && (
                  <div className="account-actions">
                    <button disabled={busy} onClick={() => void billing('portal')}>
                      {t('account.manage')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          {billingError && <p className="error small" style={{ margin: '8px 0 0' }}>{billingError}</p>}
          {confirmDelete && (
            <div className="account-confirm">
              <p className="small">{t('account.deleteConfirm')}</p>
              <div className="account-actions">
                <button className="danger" disabled={busy} onClick={() => void run(() => window.api.deleteAccount())}>
                  {t('account.deleteYes')}
                </button>
                <button disabled={busy} onClick={() => setConfirmDelete(false)}>
                  {t('account.keep')}
                </button>
              </div>
            </div>
          )}
        </>
      ) : account.status === 'signing-in' ? (
        <div className="addon-row">
          <p className="muted small" style={{ margin: 0 }}>
            {t('account.signingIn')}
          </p>
          <button onClick={() => void window.api.cancelSignIn()}>{t('account.cancel')}</button>
        </div>
      ) : (
        <div className="addon-row">
          <p className="muted small" style={{ margin: 0 }}>
            {t('account.signedOutText')}
          </p>
          <button className="primary discord" disabled={busy} onClick={() => void run(() => window.api.signIn())}>
            {t('account.signIn')}
          </button>
        </div>
      )}

      {error && <p className="error small" style={{ margin: '10px 0 0' }}>{error}</p>}
      <p className="account-legal small">
        <button className="link" onClick={() => void window.api.openLegal('terms')}>
          {t('account.terms')}
        </button>
        <span aria-hidden="true">·</span>
        <button className="link" onClick={() => void window.api.openLegal('privacy')}>
          {t('account.privacy')}
        </button>
      </p>
    </section>
  )
}
