import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOTS = ['src/components/sections', 'src/components/ui']
const PAGES = join(process.cwd(), 'src/pages')

function walk(directory: string): string[] {
  const entries = readdirSync(directory)
  const files: string[] = []
  for (const entry of entries) {
    const full = join(directory, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else if (full.endsWith('.tsx') && !full.endsWith('.test.tsx')) files.push(full)
  }
  return files
}

const presentational = ROOTS.flatMap((root) => walk(join(process.cwd(), root)))

function valueSpecifiers(source: string): string[] {
  const withoutTypes = source.replace(/^\s*import\s+type\b[^\n]*$/gm, '')
  const specifiers: string[] = []
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /^\s*import\s+['"]([^'"]+)['"]/gm,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const pattern of patterns) {
    for (const match of withoutTypes.matchAll(pattern)) {
      if (match[1]) specifiers.push(match[1])
    }
  }
  return specifiers
}

describe('frontera presentacional (ADR-016)', () => {
  it('encuentra componentes presentacionales para auditar', () => {
    expect(presentational.length).toBeGreaterThan(5)
  })

  it('no importa contenido, SEO, páginas ni valores de API', () => {
    const forbidden = [
      /^@\/content\/(?!types)/,
      /^@\/components\/seo\//,
      /^@\/pages\//,
      /^@\/layouts\//,
      /^@\/lib\/(contact-client|contact-validation|theme|seo)/,
      /^api\//,
      /^db\//,
    ]
    for (const file of presentational) {
      for (const specifier of valueSpecifiers(readFileSync(file, 'utf8'))) {
        for (const rule of forbidden) {
          expect(specifier, `${file} importa ${specifier}`).not.toMatch(rule)
        }
      }
    }
  })

  it('no usa hooks de React ni import.meta', () => {
    for (const file of presentational) {
      const source = readFileSync(file, 'utf8')
      expect(source, `${file} usa un hook`).not.toMatch(/\buse[A-Z]\w*\s*\(/)
      expect(source, `${file} usa import.meta`).not.toContain('import.meta')
    }
  })

  it('documenta la excepción de ContactPage en ADR-016', () => {
    const adr = readFileSync(join(process.cwd(), 'docs/architecture/04-adrs.md'), 'utf8')
    expect(adr).toMatch(/ADR-016[\s\S]*ContactPage[\s\S]*contenedor con formulario embebido/)
  })

  it('las páginas son contenedores: importan contenido y no contienen className', () => {
    const pages = [
      'home/HomePage.tsx',
      'projects/ProjectsPage.tsx',
      'project-detail/ProjectDetailPage.tsx',
      'services/ServicesPage.tsx',
      'about/AboutPage.tsx',
      'privacy/PrivacyPage.tsx',
    ]
    for (const page of pages) {
      const source = readFileSync(join(PAGES, page), 'utf8')
      expect(source, `${page} no importa contenido`).toMatch(/from '@\/content\//)
      expect(source, `${page} contiene className de presentación`).not.toContain('className=')
    }
  })
})
