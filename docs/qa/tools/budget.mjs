// QA · Medición de presupuestos (gzip nivel 9) de uno o varios artefactos.
// Uso: node docs/qa/tools/budget.mjs <dirDist> [...]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const gzipKb = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length / 1024

for (const dir of process.argv.slice(2)) {
  const assets = fs.readdirSync(path.join(dir, 'assets'))
  const css = assets.find((f) => f.endsWith('.css'))
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  const refs = new Set()
  for (const match of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) refs.add(match[1])
  let js = 0
  const parts = []
  for (const ref of refs) {
    if (ref.endsWith('.css')) continue
    const file = path.join(dir, ref.replace(/^\//, ''))
    if (!fs.existsSync(file)) continue
    const kb = gzipKb(file)
    js += kb
    parts.push(`${path.basename(ref)}=${kb.toFixed(2)}`)
  }
  console.log(`\n${dir}`)
  console.log(`  CSS ${css}: ${gzipKb(path.join(dir, 'assets', css)).toFixed(2)} KB gzip`)
  console.log(`  JS inicio: ${js.toFixed(2)} KB gzip (${parts.join(', ')})`)
  let maxChunk = { name: '', kb: 0 }
  for (const file of assets.filter((f) => f.endsWith('.js'))) {
    const kb = gzipKb(path.join(dir, 'assets', file))
    if (kb > maxChunk.kb) maxChunk = { name: file, kb }
  }
  console.log(`  Chunk mayor: ${maxChunk.name} = ${maxChunk.kb.toFixed(2)} KB gzip`)
  const all = assets
    .filter((f) => f.endsWith('.js'))
    .map((f) => [f, gzipKb(path.join(dir, 'assets', f))])
    .sort((a, b) => b[1] - a[1])
    .map(([f, kb]) => `${f}=${kb.toFixed(2)}`)
  console.log(`  Todos: ${all.join(' · ')}`)
}
