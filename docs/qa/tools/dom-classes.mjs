// QA · Comparación de DOM normalizado y auditoría de clases entre dos artefactos SSG.
// Uso: node docs/qa/tools/dom-classes.mjs <dirBase> <dirHead>
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM } from 'jsdom'

const ROUTES = [
  'index.html',
  'proyectos/index.html',
  'proyectos/proyecto-academico-1/index.html',
  'proyectos/proyecto-academico-2/index.html',
  'sobre-mi/index.html',
  'servicios/index.html',
  'contacto/index.html',
  'contacto/gracias/index.html',
  'privacidad/index.html',
  '404.html',
]

const IGNORED = new Set(['class', 'style', 'nonce', 'integrity', 'crossorigin'])
const NO_RULE = new Set(['sr-only', 'skip-link', 'group', 'peer'])

function attrsOf(el) {
  const out = []
  for (const attr of [...el.attributes]) {
    if (IGNORED.has(attr.name)) continue
    if ((attr.name === 'src' || attr.name === 'href') && /\/assets\/|\.css$|\.js$/.test(attr.value)) continue
    out.push(`${attr.name}=${attr.value}`)
  }
  return out.sort()
}

function walk(el, depth, lines) {
  const tag = el.tagName.toLowerCase()
  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') {
    if (tag === 'script' && el.getAttribute('type') === 'application/ld+json') {
      lines.push(`${'  '.repeat(depth)}<ld+json>${JSON.stringify(JSON.parse(el.textContent))}`)
    }
    return
  }
  const attrs = attrsOf(el)
  lines.push(`${'  '.repeat(depth)}<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`)
  let text = ''
  const flush = () => {
    const value = text.replace(/\s+/g, ' ').trim()
    if (value) lines.push(`${'  '.repeat(depth + 1)}#text: ${value}`)
    text = ''
  }
  for (const node of el.childNodes) {
    if (node.nodeType === 3) text += node.textContent
    else if (node.nodeType === 1) {
      flush()
      walk(node, depth + 1, lines)
    }
  }
  flush()
}

function canonical(html) {
  const doc = new JSDOM(html).window.document
  const lines = [`lang=${doc.documentElement.getAttribute('lang')}`, `theme=${doc.documentElement.getAttribute('data-theme') ?? ''}`, `title=${doc.title}`]
  for (const meta of doc.querySelectorAll('meta')) {
    const name = meta.getAttribute('name') ?? meta.getAttribute('property') ?? meta.getAttribute('http-equiv')
    if (name) lines.push(`meta[${name}]=${meta.getAttribute('content') ?? ''}`)
  }
  for (const link of doc.querySelectorAll('link')) {
    const rel = link.getAttribute('rel')
    if (!rel || ['stylesheet', 'modulepreload', 'preload'].includes(rel)) continue
    lines.push(`link[${rel}]=${link.getAttribute('href') ?? ''}`)
  }
  lines.sort()
  walk(doc.body, 0, lines)
  return lines
}

function classesIn(html) {
  const out = new Set()
  for (const match of html.matchAll(/class="([^"]*)"/g)) {
    for (const token of match[1].split(/\s+/)) if (token) out.add(token)
  }
  return out
}

function definedClasses(css) {
  const STOP = new Set([' ', '\n', '\r', '\t', '{', '}', ';', ',', '.', ':', '>', '+', '~', '(', ')', '[', ']', '#', '*', '=', '"', "'"])
  const defined = new Set()
  for (let i = 0; i < css.length; i++) {
    if (css[i] !== '.') continue
    let j = i + 1
    let token = ''
    while (j < css.length) {
      const ch = css[j]
      if (ch === '\\') {
        token += css[j + 1] ?? ''
        j += 2
        continue
      }
      if (STOP.has(ch)) break
      token += ch
      j++
    }
    if (token) defined.add(token)
  }
  return defined
}

const [baseDir, headDir] = process.argv.slice(2)
if (!baseDir || !headDir) {
  console.error('Uso: node docs/qa/tools/dom-classes.mjs <dirBase> <dirHead>')
  process.exit(2)
}

let domDiffs = 0
for (const route of ROUTES) {
  const a = canonical(fs.readFileSync(path.join(baseDir, route), 'utf8'))
  const b = canonical(fs.readFileSync(path.join(headDir, route), 'utf8'))
  const la = a.join('\n')
  const lb = b.join('\n')
  if (la === lb) {
    console.log(`IDENTICAL ${route} (${a.length} nodos/atributos)`)
    continue
  }
  domDiffs++
  console.log(`DIFF ${route}`)
  let shown = 0
  for (let i = 0; i < Math.max(a.length, b.length) && shown < 30; i++) {
    if (a[i] !== b[i]) {
      console.log(`  base: ${a[i] ?? '(ausente)'}\n  head: ${b[i] ?? '(ausente)'}`)
      shown++
    }
  }
}

const headCssFile = fs.readdirSync(path.join(headDir, 'assets')).find((f) => f.endsWith('.css'))
const headCss = fs.readFileSync(path.join(headDir, 'assets', headCssFile), 'utf8')
const defined = definedClasses(headCss)
const missing = new Map()
let used = 0
for (const route of ROUTES) {
  const html = fs.readFileSync(path.join(headDir, route), 'utf8')
  for (const token of classesIn(html)) {
    used++
    if (!defined.has(token) && !NO_RULE.has(token)) missing.set(token, route)
  }
}
console.log(`\nCSS ${headCssFile}: ${defined.size} selectores de clase definidos`)
if (missing.size === 0) console.log(`Clases usadas en HTML sin regla: 0 (${used} usos)`)
else {
  console.log(`Clases usadas en HTML sin regla (${missing.size}):`)
  for (const [token, route] of missing) console.log(` - ${token} (${route})`)
}
console.log(domDiffs === 0 && missing.size === 0 ? 'RESULT: OK' : 'RESULT: revisar')
process.exit(domDiffs === 0 && missing.size === 0 ? 0 : 1)
