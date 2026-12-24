import { contrastText, themeColor } from '../../shared/themes'
import type { AppConfig } from '../../shared/types'
import { syncTitleBarColors } from './TitleBar'

/** Aplica a cor do tema (classe) às variáveis CSS; o resto da paleta deriva dela em styles.css. */
export function applyTheme(cfg: AppConfig): void {
  const color = themeColor(cfg.appearance.theme)
  const root = document.documentElement
  root.style.setProperty('--class', color)
  root.style.setProperty('--accent-contrast', contrastText(color))
  root.dataset.theme = cfg.appearance.theme
  // Janelas com barra de título própria: repinta a área dos botões do Windows
  if (root.classList.contains('with-titlebar')) requestAnimationFrame(syncTitleBarColors)
}

export function startTheme(): void {
  void window.api.getConfig().then(applyTheme)
  window.api.onConfigChanged(applyTheme)
}
