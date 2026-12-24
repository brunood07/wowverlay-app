// Imagem do cartão de compartilhamento: uma janela fora da tela (renderização offscreen) abre a
// rota #/card, que desenha o pull/run e avisa o tamanho final; aí a página é capturada em PNG.
import { t } from '../shared/i18n'
import { BrowserWindow, ipcMain, type NativeImage } from 'electron'

/** Largura do cartão em px CSS; a imagem sai em 2x para ficar nítida no Discord. */
export const CARD_WIDTH = 800
const SCALE = 2
const TIMEOUT_MS = 15000

export async function renderCard(win: BrowserWindow): Promise<NativeImage> {
  try {
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const timer = setTimeout(() => {
        ipcMain.removeListener('card:ready', onReady)
        reject(new Error(t('main.cardTimeout')))
      }, TIMEOUT_MS)
      function onReady(e: Electron.IpcMainEvent, s: { width: number; height: number }) {
        if (e.sender !== win.webContents) return
        clearTimeout(timer)
        ipcMain.removeListener('card:ready', onReady)
        resolve(s)
      }
      ipcMain.on('card:ready', onReady)
    })
    const width = Math.ceil(size.width * SCALE)
    const height = Math.ceil(size.height * SCALE)
    win.setContentSize(width, height)
    // Espera o redesenho no tamanho final
    await new Promise((r) => setTimeout(r, 250))
    return await win.webContents.capturePage({ x: 0, y: 0, width, height })
  } finally {
    win.destroy()
  }
}

export function cardWindowOptions(webPreferences: Electron.WebPreferences): Electron.BrowserWindowConstructorOptions {
  return {
    show: false,
    width: CARD_WIDTH * SCALE,
    height: 1200,
    useContentSize: true,
    frame: false,
    backgroundColor: '#14161c',
    webPreferences: { ...webPreferences, offscreen: true, zoomFactor: SCALE, backgroundThrottling: false }
  }
}
