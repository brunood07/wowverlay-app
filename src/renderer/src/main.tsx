import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Overlay } from './Overlay'
import { Report } from './report/Report'
import { Settings } from './Settings'
import { CardPage } from './share/ShareCard'
import './styles.css'
import { startTheme } from './theme'
import { TitleBar } from './TitleBar'

const [route, query = ''] = (window.location.hash.replace(/^#\/?/, '') || 'setup').split('?')
const params = new URLSearchParams(query)
document.documentElement.dataset.route = route

// Janelas normais (Configurações e Relatório) têm barra de título própria
const WINDOW_TITLES: Record<string, string> = { setup: 'Configurações', report: 'Relatório de pulls' }
const windowTitle = WINDOW_TITLES[route] ?? (route === 'overlay' || route === 'card' ? null : WINDOW_TITLES.setup)
if (windowTitle) document.documentElement.classList.add('with-titlebar')
startTheme()

const pages: Record<string, () => JSX.Element> = {
  overlay: () => <Overlay />,
  report: () => <Report />,
  // Cartão de compartilhamento (janela fora da tela que vira imagem)
  card: () => <CardPage target={{ kind: params.get('kind') === 'run' ? 'run' : 'pull', id: params.get('id') ?? '' }} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {windowTitle && <TitleBar title={windowTitle} />}
    {(pages[route] ?? (() => <Settings />))()}
  </StrictMode>
)
