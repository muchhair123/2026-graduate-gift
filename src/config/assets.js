import { version as APP_VERSION } from '../../package.json'

const viteBase = import.meta.env.BASE_URL || '/'

export const ASSET_BASE = import.meta.env.VITE_ASSET_BASE || (viteBase === '/' ? '' : viteBase.replace(/\/$/, ''))

const ASSET_VERSION_QS = `v=${encodeURIComponent(APP_VERSION)}`

export function assetUrl(path) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const base = ASSET_BASE.replace(/\/$/, '')
  const assetPath = path.startsWith('/') ? path : `/${path}`
  const url = `${base}${assetPath}`.replace(/\+/g, '%2B')
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}${ASSET_VERSION_QS}`
}

export function initCssBgAssets() {
  const root = document.documentElement
  const bgImages = {
    '--bg-shot3-frame-img': '/images/bg-shot3-frame.png',
    '--bg-shot4-end-img': '/images/bg-shot4-end.png',
    '--bg-gender-select-img': '/images/bg-gender-select.png',
    '--bg-email-error-img': '/images/1-2.jpg',
    '--bg-shot7-lock-male-img': '/images/bg-shot8-end.png',
    '--bg-shot7-lock-female-img': '/images/bg-shot8-end.png',
    '--bg-shot8-end-img': '/images/bg-shot8-end.png',
    '--bg-alumni-receipt-img': '/images/bg-alumni-receipt.png',
    '--bg-canteen-report-img': '/images/bg-canteen-report.png',
    '--bg-shot2-img': '/images/bg-shot4-end.png',
    '--bg-shot3-img': '/images/bg-shot3-frame.png',
    '--bg-terminal-img': '/images/bg-shot3-frame.png',
    '--bg-cover-img': '/images/cover.png',
    '--bg-cover1-img': '/images/cover1.jpg',
    '--bg-shot07-08-img': '/images/07-08.png',
    '--bg-shot04-05-img': '/images/04-05.png',
    '--bg-shot05-06-img': '/images/05-06.png',
    '--bg-shot06-07-img': '/images/06-07.png',
  }
  const seen = new Set()
  for (const [prop, path] of Object.entries(bgImages)) {
    const url = assetUrl(path)
    root.style.setProperty(prop, `url('${url}')`)
    if (!seen.has(url)) {
      seen.add(url)
      const img = new Image()
      img.decoding = 'async'
      img.src = url
    }
  }

  const extraPreload = [
    '/images/end1.png',
    '/images/Eatboy.png',
    '/images/EatGril.jpg',
    '/images/lion-subtitle-frame.png',
    '/images/ECNU_logo.webp',
  ]
  for (const path of extraPreload) {
    const url = assetUrl(path)
    if (seen.has(url)) continue
    seen.add(url)
    const img = new Image()
    img.decoding = 'async'
    img.src = url
  }
}
