import { useEffect, useState } from 'react'
import { t } from '../../shared/i18n'
import type { AccountState, AppConfig } from '../../shared/types'

/** Aviso único de novidade (o lançamento do Pro). Some ao fechar; não aparece para quem já é Pro. */
export const NEWS_ID = 'pro-launch'

export function NewsBanner({ route }: { route: string }) {
  const [cfg, setCfg] = useState<AppConfig | null>(null)
  const [account, setAccount] = useState<AccountState | null>(null)

  useEffect(() => {
    void window.api.getConfig().then(setCfg)
    void window.api.getAccount().then(setAccount)
    const off1 = window.api.onConfigChanged(setCfg)
    const off2 = window.api.onAccountChanged(setAccount)
    return () => {
      off1()
      off2()
    }
  }, [])

  const paid = account?.user?.plan === 'pro' || account?.user?.plan === 'guild'
  if (!cfg || !account?.enabled || paid || cfg.seenNews.includes(NEWS_ID)) return null

  const close = () => void window.api.updateConfig({ seenNews: [...cfg.seenNews, NEWS_ID] })
  const open = () => {
    if (route === 'report') void window.api.openSettings()
    else document.getElementById('account')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    close()
  }

  return (
    <div className="news-banner" role="status">
      <span className="news-tag">{t('news.tag')}</span>
      <p>{t('news.pro')}</p>
      <button className="primary" onClick={open}>
        {t('news.see')}
      </button>
      <button className="link news-close" onClick={close} aria-label={t('news.close')} title={t('news.close')}>
        ×
      </button>
    </div>
  )
}
