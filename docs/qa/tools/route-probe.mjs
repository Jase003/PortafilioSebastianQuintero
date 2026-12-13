// QA · Sonda de geometría puntual para rutas cuyo árbol cambió (header → divs).
// Uso: node docs/qa/tools/route-probe.mjs <baseUrl> <headUrl> <ruta...>
import fs from 'node:fs'
import { Session, launchChrome, goto, evaluate, sleep } from './cdp.mjs'

const [BASE, HEAD, ...routes] = process.argv.slice(2)
const port = 9372
const { proc, dir } = launchChrome(port)
const session = await Session.connect(port)
const page = await session.newPage()

const PROBE = `(() => {
  const box = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    const n = (v) => Math.round(v * 100) / 100
    return [n(r.x), n(r.y + window.scrollY), n(r.width), n(r.height)].join(',')
  }
  const h1 = document.querySelector('h1')
  const firstBlock = document.querySelector('main > div > div, main > div > header')
  return {
    docHeight: document.documentElement.scrollHeight,
    h1: box(h1),
    firstBlock: box(firstBlock),
    select: box(document.querySelector('select')),
    firstArticle: box(document.querySelector('article')),
    footer: box(document.querySelector('footer')),
    main: box(document.querySelector('main')),
  }
})()`

async function measure(url, width) {
  await session.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, page)
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, page)
  await goto(session, page, url)
  await sleep(70)
  return evaluate(session, page, PROBE)
}

let failures = 0
for (const route of routes) {
  for (const width of [320, 1440]) {
    const a = await measure(BASE + route, width)
    const b = await measure(HEAD + route, width)
    const keys = Object.keys(a)
    const diff = keys.filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]))
    console.log(`${route} ${width}px: ${diff.length === 0 ? 'IDÉNTICO' : 'DIFF en ' + diff.join(', ')}`)
    if (diff.length) {
      failures++
      for (const key of diff) console.log(`   ${key}: base=${JSON.stringify(a[key])} head=${JSON.stringify(b[key])}`)
    }
  }
}

proc.kill()
try {
  fs.rmSync(dir, { recursive: true, force: true })
} catch {
  // ignorado
}
process.exit(failures === 0 ? 0 : 1)
