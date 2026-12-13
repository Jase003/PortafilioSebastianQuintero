import { createHash } from 'node:crypto'
import { readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { projects } from '../src/content/projects'
import { routeMeta } from '../src/content/route-meta'
import { site } from '../src/content/site'

const root = process.cwd()
const dist = resolve(root, 'dist')

const SCRIPT_PATTERN = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi

function isExecutableInlineScript(attributes: string): boolean {
  if (/\bsrc\s*=/i.test(attributes)) return false
  if (/type\s*=\s*["']application\/(?:ld\+json|json)["']/i.test(attributes)) return false
  if (/type\s*=\s*["']text\/plain["']/i.test(attributes)) return false
  return true
}

async function listHtmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...(await listHtmlFiles(full)))
    else if (entry.name.endsWith('.html')) files.push(full)
  }
  return files
}

function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = []
  for (const match of html.matchAll(SCRIPT_PATTERN)) {
    const attributes = match[1] ?? ''
    const content = match[2] ?? ''
    if (!isExecutableInlineScript(attributes) || content.trim() === '') continue
    hashes.push(createHash('sha256').update(content, 'utf8').digest('base64'))
  }
  return hashes
}

const titleByPath = new Map<string, string>([
  ...routeMeta.map((meta) => [meta.path, meta.title] as const),
  ...projects.map(
    (project) => [`/proyectos/${project.slug}/`, `${project.title} — ${site.name}`] as const,
  ),
  ['/contacto/gracias/', `Mensaje enviado — ${site.name}`],
  ['/404/', `Página no encontrada — ${site.name}`],
])

function pathFromFile(file: string): string {
  const relativePath = relative(dist, file).split(sep).join('/')
  const withoutIndex = relativePath.replace(/index\.html$/, '')
  return `/${withoutIndex}`
}

function normalizeHead(html: string, path: string): string {
  const title = titleByPath.get(path) ?? `Portafolio — ${site.name}`
  const withoutTitles = html.replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
  return withoutTitles.replace(/<head([^>]*)>/i, `<head$1><title data-rh="true">${title}</title>`)
}

function siteHost(): string {
  if (process.env.SITE_DOMAIN) return process.env.SITE_DOMAIN
  try {
    return new URL(process.env.VITE_SITE_URL ?? 'https://example.com').host
  } catch {
    return 'example.com'
  }
}

async function main() {
  if (!existsSync(dist)) {
    throw new Error('dist/ no existe: ejecuta el build antes del postbuild')
  }

  const htaccessSource = resolve(root, 'deploy/.htaccess')
  if (!existsSync(htaccessSource)) {
    throw new Error('deploy/.htaccess no existe')
  }

  let htmlFiles = await listHtmlFiles(dist)

  // Normaliza el <head>: deja exactamente un <title>, derivado del contenido
  // tipado (routeMeta/projects), para no depender del orden en que Helmet
  // fusiona el título del template con el de la página.
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8')
    const normalized = normalizeHead(html, pathFromFile(file))
    if (normalized !== html) await writeFile(file, normalized, 'utf8')
  }

  htmlFiles = await listHtmlFiles(dist)
  const hashes = new Set<string>()
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8')
    for (const hash of inlineScriptHashes(html)) hashes.add(hash)
  }

  const hashList = [...hashes]
  if (hashList.length === 0) {
    throw new Error('postbuild: no se encontraron scripts inline (¿se ejecutó el SSG?)')
  }

  const cspHashes = hashList.map((hash) => `'sha256-${hash}'`).join(' ')
  const host = siteHost()
  let apiOrigin = `https://api.${host}`
  if (process.env.VITE_API_BASE_URL) {
    try {
      apiOrigin = new URL(process.env.VITE_API_BASE_URL).origin
    } catch {
      apiOrigin = `https://api.${host}`
    }
  }
  let htaccess = (await readFile(htaccessSource, 'utf8'))
    .replaceAll('https://api.[DOMINIO]', apiOrigin)
    .replaceAll('[DOMINIO]', host)
  htaccess = htaccess.replace(/script-src 'self'/, `script-src 'self' ${cspHashes}`)

  if (!htaccess.includes('sha256-')) {
    throw new Error('postbuild: no se pudieron inyectar los hashes CSP en script-src')
  }
  if (htaccess.includes('[DOMINIO]')) {
    throw new Error('postbuild: quedó el marcador [DOMINIO] en dist/.htaccess')
  }

  await writeFile(resolve(dist, '.htaccess'), htaccess, 'utf8')
  console.log(
    `postbuild: .htaccess copiado a dist/ (dominio: ${host}, ${hashList.length} hashes CSP para scripts inline)`,
  )

  const notFoundSource = resolve(dist, '404/index.html')
  if (!existsSync(notFoundSource)) {
    throw new Error('dist/404/index.html no existe: el manifiesto de rutas no incluye 404')
  }
  const html = await readFile(notFoundSource, 'utf8')
  const withNoindex = html.includes('name="robots"')
    ? html
    : html.replace('</head>', '<meta name="robots" content="noindex, nofollow" /></head>')
  await writeFile(resolve(dist, '404.html'), withNoindex, 'utf8')
  await rm(resolve(dist, '404'), { recursive: true, force: true })
  console.log('postbuild: 404.html generado y /404/ eliminado')

  const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8')) as {
    version: string
  }
  await writeFile(
    resolve(dist, 'version.json'),
    `${JSON.stringify(
      {
        version: process.env.VITE_APP_VERSION ?? pkg.version,
        builtAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
    'utf8',
  )
  console.log(`postbuild: version.json (${process.env.VITE_APP_VERSION ?? pkg.version})`)
}

await main()
