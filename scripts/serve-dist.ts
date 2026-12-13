import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const root = resolve(process.cwd(), 'dist')
const port = Number(process.env.PORT ?? 4173)

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
}

function resolveFile(pathname: string): string | null {
  const decoded = decodeURIComponent(pathname.split('?')[0] ?? '/')
  const safe = normalize(decoded).replace(/^(\.\.[/\\])+/, '')
  const candidates = [
    join(root, safe),
    join(root, safe, 'index.html'),
    join(root, `${safe}.html`),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${port}`)
  const file = resolveFile(url.pathname)

  if (!file) {
    const notFound = join(root, '404.html')
    if (existsSync(notFound)) {
      response.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex',
      })
      response.end(readFileSync(notFound))
      return
    }
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not found')
    return
  }

  const type = contentTypes[extname(file)] ?? 'application/octet-stream'
  response.writeHead(200, { 'Content-Type': type })
  response.end(readFileSync(file))
})

server.listen(port, () => {
  console.log(`Sirviendo dist/ en http://localhost:${port}`)
})
