import { describe, expect, it } from 'vitest'
import { profileSchema, projectSchema, privacySchema, routeMetaSchema, serviceSchema, siteSchema } from './schema'
import { profile } from './profile'
import { privacyPolicy } from './privacy'
import { projects } from './projects'
import { routeMeta } from './route-meta'
import { services } from './services'
import { site } from './site'

describe('contenido', () => {
  it('valida el sitio, el perfil y la política de privacidad', () => {
    expect(siteSchema.safeParse(site).success).toBe(true)
    expect(profileSchema.safeParse(profile).success).toBe(true)
    expect(privacySchema.safeParse(privacyPolicy).success).toBe(true)
  })

  it('valida servicios y proyectos con slugs únicos', () => {
    for (const service of services) {
      expect(serviceSchema.safeParse(service).success).toBe(true)
    }
    for (const project of projects) {
      expect(projectSchema.safeParse(project).success).toBe(true)
    }
    const slugs = projects.map((project) => project.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('mantiene metadatos SEO dentro de los límites', () => {
    for (const meta of routeMeta) {
      expect(routeMetaSchema.safeParse(meta).success).toBe(true)
      expect(meta.title.length).toBeLessThanOrEqual(60)
      expect(meta.description.length).toBeLessThanOrEqual(160)
    }
  })

  it('alinea la versión de la política con la del sitio', () => {
    expect(privacyPolicy.version).toBe(site.policyVersion)
  })
})
