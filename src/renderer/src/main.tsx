import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Overlay } from './Overlay'
import { Report } from './report/Report'
import { Settings } from './Settings'
import './styles.css'
import { startTheme } from './theme'

const route = window.location.hash.replace(/^#\/?/, '') || 'setup'
document.documentElement.dataset.route = route
startTheme()

const pages: Record<string, () => JSX.Element> = {
  overlay: () => <Overlay />,
  report: () => <Report />
}

createRoot(document.getElementById('root')!).render(<StrictMode>{(pages[route] ?? (() => <Settings />))()}</StrictMode>)
