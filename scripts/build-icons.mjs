// Gera os ícones rasterizados a partir dos SVGs em resources/icons.
// Uso: npm run icons [-- <caminho do Chrome/Edge>]   (renderiza com o Edge instalado no Windows)
//   - build/icon.png (512) e build/icon.ico (16–256) para o instalador e o executável
//   - resources/icons/icon.png (256) para as janelas
//   - resources/icons/tray.png (16) e tray@2x.png (32) para a bandeja
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const [browserPath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'] = process.argv.slice(2)
const puppeteer = createRequire(join(root, 'package.json'))('puppeteer-core')

const icons = join(root, 'resources', 'icons')
const buildDir = join(root, 'build')
mkdirSync(buildDir, { recursive: true })

const browser = await puppeteer.launch({ executablePath: browserPath, headless: true })
const page = await browser.newPage()

async function render(svgFile, size) {
  const svg = readFileSync(join(icons, svgFile), 'utf8')
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 })
  await page.setContent(
    `<html><body style="margin:0;background:transparent">` +
      `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}" style="display:block"></body></html>`
  )
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
}

/** ICO com imagens PNG embutidas (suportado pelo Windows Vista+). */
function ico(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  const dir = Buffer.alloc(16 * images.length)
  let offset = 6 + dir.length
  images.forEach(({ size, png }, i) => {
    const o = i * 16
    dir.writeUInt8(size >= 256 ? 0 : size, o)
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1)
    dir.writeUInt8(0, o + 2)
    dir.writeUInt8(0, o + 3)
    dir.writeUInt16LE(1, o + 4)
    dir.writeUInt16LE(32, o + 6)
    dir.writeUInt32LE(png.length, o + 8)
    dir.writeUInt32LE(offset, o + 12)
    offset += png.length
  })
  return Buffer.concat([header, dir, ...images.map((x) => x.png)])
}

const sizes = [16, 24, 32, 48, 64, 128, 256]
const pngs = []
for (const size of sizes) pngs.push({ size, png: await render('icon.svg', size) })
writeFileSync(join(buildDir, 'icon.ico'), ico(pngs))
writeFileSync(join(buildDir, 'icon.png'), await render('icon.svg', 512))
writeFileSync(join(icons, 'icon.png'), pngs.find((x) => x.size === 256).png)
writeFileSync(join(icons, 'tray.png'), await render('tray.svg', 16))
writeFileSync(join(icons, 'tray@2x.png'), await render('tray.svg', 32))

await browser.close()
console.log('ícones gerados em build/ e resources/icons/')
