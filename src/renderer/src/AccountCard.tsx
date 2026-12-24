import { useEffect, useState } from 'react'
import { t, tMaybe } from '../../shared/i18n'
import type { AccountState } from '../../shared/types'

/** Conta WoWverlay (login com Discord). Só aparece quando as contas estão ativas. */
export function AccountCard() {
  const [account, setAccount] = useState<AccountState | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    void window.api.getAccount().then(setAccount)
    return window.api.onAccountChanged(setAccount)
  }, [])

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
    </section>
  )
}
