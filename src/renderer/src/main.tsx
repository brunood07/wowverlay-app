import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Overlay } from './Overlay'
import { Report } from './report/Report'
import { Settings } from './Settings'
import { CardPage } from './share/ShareCard'
import './styles.css'
import { startTheme } from './theme'

const [route, query = ''] = (window.location.hash.replace(/^#\/?/, '') || 'setup').split('?')
const params = new URLSearchParams(query)
document.documentElement.dataset.route = route
startTheme()

const pages: Record<string, () => JSX.Element> = {
  overlay: () => <Overlay />,
  report: () => <Report />,
  // Cartão de compartilhamento (janela fora da tela que vira imagem)
  card: () => <CardPage target={{ kind: params.get('kind') === 'run' ? 'run' : 'pull', id: params.get('id') ?? '' }} />
}

createRoot(document.getElementById('root')!).render(<StrictMode>{(pages[route] ?? (() => <Settings />))()}</StrictMode>)
