import icon from '../../../resources/icons/icon.svg'

/** Barra de título própria (a janela usa titleBarStyle "hidden"); os botões do Windows ficam à direita. */
export function TitleBar({ title }: { title: string }) {
  return (
    <div className="titlebar">
      <img src={icon} alt="" width={16} height={16} />
      <span className="titlebar-app">WoWverlay</span>
      <span className="titlebar-sep">·</span>
      <span className="titlebar-title">{title}</span>
    </div>
  )
}

/** Converte qualquer cor CSS (inclusive color-mix/oklab) para #rrggbb. */
function toHex(css: string, fallback: string): string {
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    const ctx = c.getContext('2d')!
    ctx.fillStyle = fallback
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`
  } catch {
    return fallback
  }
}

/** Pinta a área dos botões do Windows com a mesma cor da barra (muda com o tema). */
export function syncTitleBarColors(): void {
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;background:var(--titlebar);color:var(--text)'
  document.body.appendChild(probe)
  const s = getComputedStyle(probe)
  const colors = { color: toHex(s.backgroundColor, '#14161c'), symbolColor: toHex(s.color, '#e8e9ee') }
  probe.remove()
  window.api.setTitleBarColors(colors)
}
