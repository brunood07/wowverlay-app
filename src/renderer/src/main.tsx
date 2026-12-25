import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { getLocale, intlTag, setLocale, t } from '../../shared/i18n'
import { Overlay } from './Overlay'
import { Report } from './report/Report'
import { Settings } from './Settings'
import { CardPage } from './share/ShareCard'
import '@fontsource-variable/inter/wght.css'
import './styles.css'
import { applyTheme } from './theme'
import { TitleBar } from './TitleBar'
import { NewsBanner } from './NewsBanner'

const [route, query = ''] = (window.location.hash.replace(/^#\/?/, '') || 'setup').split('?')
const params = new URLSearchParams(query)
document.documentElement.dataset.route = route

// Janelas normais (Configurações e Relatório) têm barra de título própria
const hasTitleBar = route !== 'overlay' && route !== 'card'
if (hasTitleBar) document.documentElement.classList.add('with-titlebar')

const pages: Record<string, () => JSX.Element> = {
  overlay: () => <Overlay />,
  report: () => <Report />,
  // Cartão de compartilhamento (janela fora da tela que vira imagem)
  card: () => <CardPage target={{ kind: params.get('kind') === 'run' ? 'run' : 'pull', id: params.get('id') ?? '' }} />
}

// O idioma vem da config antes do primeiro desenho; trocar de idioma recarrega a janela
void window.api.getConfig().then((cfg) => {
  setLocale(cfg.language)
  document.documentElement.lang = intlTag()
  applyTheme(cfg)
  window.api.onConfigChanged((next) => {
    if ((next.language ?? 'pt-BR') !== getLocale()) location.reload()
    else applyTheme(next)
  })
  const title = route === 'report' ? t('titlebar.report') : t('titlebar.settings')
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {hasTitleBar && <TitleBar title={title} />}
      {hasTitleBar && <NewsBanner route={route} />}
      {(pages[route] ?? (() => <Settings />))()}
    </StrictMode>
  )
})
