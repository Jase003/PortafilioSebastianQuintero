// QA · Auditoría en navegador: geometría comparada, axe, consola y reflow.
// Uso: node docs/qa/tools/browser-audit.mjs <baseUrl> <headUrl>
import fs from 'node:fs'
import { Session, launchChrome, goto, evaluate, sleep } from './cdp.mjs'

const [BASE, HEAD] = process.argv.slice(2)
const ROUTES = [
  '/',
  '/proyectos/',
  '/proyectos/proyecto-academico-1/',
  '/proyectos/proyecto-academico-2/',
  '/sobre-mi/',
  '/servicios/',
  '/contacto/',
  '/contacto/gracias/',
  '/privacidad/',
  '/404.html',
]
const WIDTHS_MAIN = [320, 1440]
const WIDTHS_HOME = [320, 360, 768, 1024, 1440]

const FINGERPRINT = `(() => {
  const out = []
  let i = 0
  for (const el of document.querySelectorAll('body *')) {
    const tag = el.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style') continue
    const r = el.getBoundingClientRect()
    const n = (v) => Math.round(v * 100) / 100
    out.push(tag + '#' + (i++) + '|' + n(r.x) + ',' + n(r.y + window.scrollY) + ',' + n(r.width) + ',' + n(r.height))
  }
  return out
})()`

const axeSource = fs.readFileSync(new URL('../../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8')
const port = 9371
const { proc, dir } = launchChrome(port)
const session = await Session.connect(port)
const page = await session.newPage()

const consoleErrors = []
session.ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push('console.error')
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') consoleErrors.push(msg.params.entry.text)
})
await session.send('Log.enable', {}, page)
await session.send('Runtime.enable', {}, page)

async function load(url, width, theme) {
  await session.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, page)
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, page)
  await goto(session, page, url)
  await evaluate(session, page, `document.documentElement.dataset.theme = ${JSON.stringify(theme)}; localStorage.setItem('theme', ${JSON.stringify(theme)}); true`)
  await sleep(70)
}

let comparisons = 0
let geometryDiffs = 0
let overflow = 0
const diffs = []
for (const route of ROUTES) {
  const widths = route === '/' ? WIDTHS_HOME : WIDTHS_MAIN
  for (const theme of ['light', 'dark']) {
    for (const width of widths) {
      comparisons++
      await load(BASE + route, width, theme)
      const a = await evaluate(session, page, FINGERPRINT)
      const overflowBase = await evaluate(session, page, 'document.documentElement.scrollWidth > window.innerWidth')
      await load(HEAD + route, width, theme)
      const b = await evaluate(session, page, FINGERPRINT)
      const overflowHead = await evaluate(session, page, 'document.documentElement.scrollWidth > window.innerWidth')
      if (overflowBase || overflowHead) overflow++
      if (a.length !== b.length) {
        geometryDiffs++
        diffs.push(`${route} ${theme} ${width}px: nº de elementos ${a.length} → ${b.length}`)
        continue
      }
      let changed = 0
      let sample = ''
      for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
          changed++
          if (!sample) sample = `${a[i]}  ->  ${b[i]}`
        }
      }
      if (changed) {
        geometryDiffs++
        diffs.push(`${route} ${theme} ${width}px: ${changed} elemento(s) · ${sample}`)
      }
    }
  }
}

// axe + consola en HEAD (10 documentos × 2 temas)
const axeResults = []
for (const route of ROUTES) {
  for (const theme of ['light', 'dark']) {
    consoleErrors.length = 0
    await load(HEAD + route, 360, theme)
    await evaluate(session, page, axeSource)
    const violations = await evaluate(session, page, `axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((v) => v.id + '(' + v.nodes.length + ')'))`, true)
    axeResults.push({ route, theme, violations, consoleErrors: [...consoleErrors] })
  }
}

console.log(`Comparaciones de geometría: ${comparisons}`)
console.log(`Diferencias: ${geometryDiffs}`)
for (const line of diffs.slice(0, 30)) console.log(` - ${line}`)
console.log(`Desbordamientos horizontales: ${overflow}`)
console.log(`\naxe: ${axeResults.length} auditorías`)
const total = axeResults.reduce((sum, r) => sum + r.violations.length, 0)
const consoleTotal = axeResults.reduce((sum, r) => sum + r.consoleErrors.length, 0)
console.log(`Violaciones: ${total} · errores de consola: ${consoleTotal}`)
for (const r of axeResults) if (r.violations.length) console.log(` - ${r.route} ${r.theme}: ${r.violations.join(', ')}`)

proc.kill()
try {
  fs.rmSync(dir, { recursive: true, force: true })
} catch {
  // ignorado
}
