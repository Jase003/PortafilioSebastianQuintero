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

describe('frontera presentacional (ADR-016)', () => {
  it('encuentra componentes presentacionales para auditar', () => {
    expect(presentational.length).toBeGreaterThan(5)
  })

  it('no importa contenido, SEO, páginas ni valores de API', () => {
    for (const file of presentational) {
      const source = readFileSync(file, 'utf8')
      const imports = source.match(/^import[\s\S]*?from\s+'[^']+'/gm) ?? []
      for (const statement of imports) {
        const isTypeOnly = /^import\s+type\b/.test(statement)
        if (isTypeOnly) continue
        expect(statement, `${file} importa contenido/SEO/página`).not.toMatch(
          /from\s+'@\/(content\/(?!types)|components\/seo|pages|layouts)/,
        )
        expect(statement, `${file} importa API/tema`).not.toMatch(
          /from\s+'@\/lib\/(contact-client|contact-validation|theme|seo)/,
        )
      }
    }
  })

  it('no usa hooks ni import.meta', () => {
    for (const file of presentational) {
      const source = readFileSync(file, 'utf8')
      expect(source, `${file} usa hooks`).not.toMatch(/\buse(State|Effect|Memo|Ref|Callback|Context)\s*\(/)
      expect(source, `${file} usa import.meta`).not.toContain('import.meta')
    }
  })

  it('documenta la excepción de ContactPage en ADR-016', () => {
    const adr = readFileSync(join(process.cwd(), 'docs/architecture/04-adrs.md'), 'utf8')
    expect(adr).toMatch(/ADR-016[\s\S]*ContactPage[\s\S]*contenedor con formulario embebido/)
  })

  it('mantiene las páginas como contenedores con contenido', () => {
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
    }
  })
})
