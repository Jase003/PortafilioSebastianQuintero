import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { projects } from '../src/content/projects'
import { routeMeta } from '../src/content/route-meta'

const root = process.cwd()
const dist = resolve(root, 'dist')
const siteUrl = (process.env.VITE_SITE_URL ?? 'https://example.com').replace(/\/+$/, '')

const today = new Date().toISOString().slice(0, 10)

interface Entry {
  path: string
  changefreq: string
  priority: number
}

const entries: Entry[] = [
  ...routeMeta.map((meta) => ({
    path: meta.path,
    changefreq: meta.changefreq,
    priority: meta.priority,
  })),
  ...projects.map((project) => ({
    path: `/proyectos/${project.slug}/`,
    changefreq: 'yearly',
    priority: 0.7,
  })),
]

const seen = new Set<string>()
const unique = entries.filter((entry) => {
  if (seen.has(entry.path)) return false
  seen.add(entry.path)
  return true
})

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${unique
  .map(
    (entry) => `  <url>
    <loc>${siteUrl}${entry.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`

const robots = `User-agent: *
Allow: /
Disallow: /contacto/gracias/
Disallow: /cv/

Sitemap: ${siteUrl}/sitemap.xml
`

mkdirSync(dist, { recursive: true })
writeFileSync(resolve(dist, 'sitemap.xml'), xml, 'utf8')
writeFileSync(resolve(dist, 'robots.txt'), robots, 'utf8')

console.log(`sitemap: ${unique.length} URLs generadas para ${siteUrl}`)
