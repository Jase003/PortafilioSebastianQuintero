import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { projects } from '../src/content/projects'
import { routeMeta } from '../src/content/route-meta'

const root = process.cwd()
const dist = resolve(root, 'dist')
const errors: string[] = []
const strict = process.env.STRICT_CONTENT === '1'
const siteUrl = (process.env.VITE_SITE_URL ?? 'https://example.com').replace(/\/+$/, '')

function fileForPath(path: string): string {
  if (path === '/') return resolve(dist, 'index.html')
  return resolve(dist, `${path.replace(/^\/|\/$/g, '')}/index.html`)
}

function read(file: string): string {
  if (!existsSync(file)) {
    errors.push(`falta el archivo ${file.replace(root, 'dist')}`)
    return ''
  }
  return readFileSync(file, 'utf8')
}

function expect(condition: boolean, message: string) {
  if (!condition) errors.push(message)
}

function metaContent(html: string, name: string, attribute: 'name' | 'property' = 'name'): string | null {
  const pattern = new RegExp(`<meta[^>]*${attribute}="${name}"[^>]*content="([^"]*)"`, 'i')
  const reversed = new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attribute}="${name}"`, 'i')
  return html.match(pattern)?.[1] ?? html.match(reversed)?.[1] ?? null
}

interface PageCheck {
  path: string
  title: string
  description: string
  noindex?: boolean
}

const pages: PageCheck[] = [
  ...routeMeta.map((meta) => ({
    path: meta.path,
    title: meta.title,
    description: meta.description,
    ...(meta.noindex ? { noindex: meta.noindex } : {}),
  })),
  ...projects.map((project) => ({
    path: `/proyectos/${project.slug}/`,
    title: project.title,
    description: project.summary,
  })),
  { path: '/contacto/gracias/', title: 'gracias', description: 'confirmación' },
]

for (const page of pages) {
  const html = read(fileForPath(page.path))
  if (!html) continue

  const label = page.path

  expect(/<html[^>]*lang="es-CO"/i.test(html), `${label}: html sin lang="es-CO"`)

  const titleTags = html.match(/<title[^>]*>/gi) ?? []
  expect(titleTags.length === 1, `${label}: ${titleTags.length} etiquetas <title> (debe haber 1)`)
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? ''
  expect(title.length > 0, `${label}: sin <title>`)
  expect(title.length <= 60, `${label}: title de ${title.length} caracteres (máx. 60)`)

  const descriptionTags = html.match(/<meta[^>]*name="description"/gi) ?? []
  expect(descriptionTags.length === 1, `${label}: ${descriptionTags.length} meta description (debe haber 1)`)

  const description = metaContent(html, 'description') ?? ''
  expect(description.length >= 40, `${label}: description ausente o menor de 40 caracteres`)
  expect(description.length <= 160, `${label}: description de ${description.length} caracteres (máx. 160)`)

  const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/i)?.[1] ?? ''
  expect(canonical.startsWith(siteUrl), `${label}: canonical ausente o fuera del dominio (${canonical})`)

  expect(metaContent(html, 'og:title', 'property') !== null, `${label}: falta og:title`)
  expect(metaContent(html, 'og:description', 'property') !== null, `${label}: falta og:description`)
  expect(metaContent(html, 'og:image', 'property') !== null, `${label}: falta og:image`)
  expect(metaContent(html, 'og:url', 'property') !== null, `${label}: falta og:url`)
  expect(metaContent(html, 'twitter:card') !== null, `${label}: falta twitter:card`)

  const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length
  expect(h1Count === 1, `${label}: se esperaba un H1 y hay ${h1Count}`)

  if (page.noindex) {
    expect(/name="robots"[^>]*noindex/i.test(html), `${label}: falta meta robots noindex`)
  }

  expect(!/lorem ipsum/i.test(html), `${label}: contiene lorem ipsum`)
}

const home = read(resolve(dist, 'index.html'))
expect(home.includes('application/ld+json'), 'inicio: falta JSON-LD')
expect(/@type"\s*:\s*"Person"/.test(home), 'inicio: el JSON-LD no declara Person')
expect(home.includes('Saltar al contenido'), 'inicio: falta el enlace de salto al contenido')

const notFound = read(resolve(dist, '404.html'))
expect(notFound.length > 0, '404.html no existe')
expect(!notFound.includes('rel="canonical" href="' + siteUrl + '/404/'), '404.html: canonical interno de 404')

const sitemap = read(resolve(dist, 'sitemap.xml'))
for (const meta of routeMeta) {
  expect(sitemap.includes(`${siteUrl}${meta.path}`), `sitemap: falta ${meta.path}`)
}
for (const project of projects) {
  const path = `${siteUrl}/proyectos/${project.slug}/`
  expect(sitemap.includes(path), `sitemap: falta ${path}`)
}
expect(!sitemap.includes('/404'), 'sitemap: no debe incluir 404')
expect(!sitemap.includes('/gracias/'), 'sitemap: no debe incluir la página de gracias')

const robots = read(resolve(dist, 'robots.txt'))
expect(robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`), 'robots.txt: no referencia el sitemap')

const htaccess = read(resolve(dist, '.htaccess'))
expect(/ErrorDocument\s+404\s+\/404\.html/.test(htaccess), '.htaccess: falta ErrorDocument 404')
expect(/Content-Security-Policy/i.test(htaccess), '.htaccess: falta CSP')
expect(/X-Content-Type-Options/i.test(htaccess), '.htaccess: falta nosniff')
expect(/Strict-Transport-Security/i.test(htaccess), '.htaccess: falta HSTS')

const scriptSrc = htaccess.match(/script-src([^;]+)/i)?.[1] ?? ''
expect(scriptSrc.length > 0, '.htaccess: falta la directiva script-src')
expect(!/unsafe-inline/i.test(scriptSrc), '.htaccess: script-src no debe permitir unsafe-inline')

const inlineScriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
for (const page of pages) {
  const html = read(fileForPath(page.path))
  if (!html) continue
  for (const match of html.matchAll(inlineScriptPattern)) {
    const attributes = match[1] ?? ''
    if (/\bsrc\s*=/i.test(attributes)) continue
    if (/type\s*=\s*["']application\/(?:ld\+json|json)["']/i.test(attributes)) continue
    const content = match[2] ?? ''
    if (content.trim() === '') continue
    const hash = createHash('sha256').update(content, 'utf8').digest('base64')
    expect(
      scriptSrc.includes(`'sha256-${hash}'`),
      `${page.path}: script inline sin hash en la CSP (${hash.slice(0, 8)}…)`,
    )
  }
}

const secretPatterns = [/postgres:\/\/[^"'\\s]+/i, /sk_live_[A-Za-z0-9]+/, /re_[A-Za-z0-9]{16,}/]
for (const pattern of secretPatterns) {
  expect(!pattern.test(home), `inicio: posible secreto en el HTML (${pattern})`)
}
expect(!home.includes('DATABASE_URL'), 'inicio: aparece DATABASE_URL en el HTML')

// Escaneo de secretos en TODO el artefacto (HTML, CSS y JS), no solo el inicio.
const assetFiles: string[] = []
function walk(directory: string) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = resolve(directory, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(?:html|css|js|json)$/.test(entry.name)) assetFiles.push(full)
  }
}
if (existsSync(dist)) walk(dist)

for (const file of assetFiles) {
  const content = readFileSync(file, 'utf8')
  const label = file.replace(`${dist}\\`, '').replace(`${dist}/`, '')
  expect(!/postgres:\/\/[^\s"'`]+/i.test(content), `${label}: posible cadena de conexión Postgres`)
  expect(!/sk_live_[A-Za-z0-9]+/.test(content), `${label}: posible clave de servicio`)
  expect(!/re_[A-Za-z0-9]{16,}/.test(content), `${label}: posible clave de Resend`)
  expect(!/DATABASE_URL\s*=/.test(content), `${label}: asignación de DATABASE_URL`)
}

const notFoundHtml = read(resolve(dist, '404.html'))
expect(
  /Página no encontrada/i.test(notFoundHtml),
  '404.html: el título no describe la página de error',
)

if (strict) {
  expect(
    !/example\.com/.test(siteUrl),
    'STRICT_CONTENT=1: VITE_SITE_URL contiene el placeholder example.com',
  )
  expect(
    /^https:\/\//.test(siteUrl),
    'STRICT_CONTENT=1: VITE_SITE_URL debe ser una URL absoluta https',
  )

  const contactHtml = read(fileForPath('/contacto/'))
  const formAction = contactHtml.match(/<form[^>]*action="([^"]*)"/i)?.[1] ?? ''
  expect(
    formAction.startsWith('https://'),
    `STRICT_CONTENT=1: el formulario usa action relativa ("${formAction}"): define VITE_API_BASE_URL`,
  )

  expect(!/\[PENDIENTE\]/.test(home), 'STRICT_CONTENT=1: el HTML publicado contiene [PENDIENTE]')
  for (const page of pages) {
    const pageHtml = read(fileForPath(page.path))
    expect(
      !/\[PENDIENTE\]/.test(pageHtml),
      `STRICT_CONTENT=1: ${page.path} contiene [PENDIENTE]`,
    )
  }
}

if (errors.length > 0) {
  console.error(`verify:build FALLÓ con ${errors.length} problema(s):`)
  for (const error of errors) console.error(` - ${error}`)
  process.exit(1)
}

console.log(`verify:build OK — ${pages.length} páginas verificadas en ${dist}`)
