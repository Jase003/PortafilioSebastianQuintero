import type { ZodType } from 'zod'
import {
  containsPending,
  privacySchema,
  profileSchema,
  projectSchema,
  routeMetaSchema,
  serviceSchema,
  siteSchema,
} from '../src/content/schema'
import { profile } from '../src/content/profile'
import { privacyPolicy } from '../src/content/privacy'
import { projects } from '../src/content/projects'
import { routeMeta } from '../src/content/route-meta'
import { services } from '../src/content/services'
import { site } from '../src/content/site'

const errors: string[] = []
const strict = process.env.STRICT_CONTENT === '1'

function check(schema: ZodType, value: unknown, label: string) {
  const result = schema.safeParse(value)
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${label}: ${issue.path.map(String).join('.')} — ${issue.message}`)
    }
  }
}

check(siteSchema, site, 'site')
check(profileSchema, profile, 'profile')
check(privacySchema, privacyPolicy, 'privacy')
services.forEach((service, index) => check(serviceSchema, service, `services[${index}]`))
projects.forEach((project, index) => check(projectSchema, project, `projects[${index}]`))
routeMeta.forEach((meta, index) => check(routeMetaSchema, meta, `routeMeta[${index}]`))

const slugs = new Set<string>()
for (const project of projects) {
  if (slugs.has(project.slug)) errors.push(`projects: slug duplicado "${project.slug}"`)
  slugs.add(project.slug)

  if (!project.summary.endsWith('.')) {
    errors.push(`projects/${project.slug}: el resumen debe terminar en punto`)
  }

  const composedTitle = `${project.title} — ${site.name}`
  if (composedTitle.length > 60) {
    errors.push(`projects/${project.slug}: title compuesto supera 60 caracteres (${composedTitle.length})`)
  }
}

const serviceIds = new Set<string>()
for (const service of services) {
  if (serviceIds.has(service.id)) errors.push(`services: id duplicado "${service.id}"`)
  serviceIds.add(service.id)
}

const staticPaths = new Set(routeMeta.map((meta) => meta.path))
for (const item of site.nav) {
  if (!staticPaths.has(item.href)) {
    errors.push(`site.nav: "${item.href}" no tiene metadatos en routeMeta`)
  }
}

if (privacyPolicy.version !== site.policyVersion) {
  errors.push(
    `privacy: version "${privacyPolicy.version}" no coincide con site.policyVersion "${site.policyVersion}"`,
  )
}

if (privacyPolicy.updatedAt !== privacyPolicy.version) {
  errors.push('privacy: updatedAt debe coincidir con version en el MVP')
}

if (strict) {
  const pending: string[] = []
  const collect = (label: string, value: unknown) => {
    if (containsPending(value)) pending.push(label)
  }
  collect('site', site)
  collect('profile', profile)
  collect('privacy', privacyPolicy)
  services.forEach((service, index) => collect(`services[${index}]`, service))
  projects.forEach((project, index) => collect(`projects[${index}]`, project))
  if (pending.length > 0) {
    errors.push(`STRICT_CONTENT=1: quedan ${pending.length} bloques con [PENDIENTE]: ${pending.join(', ')}`)
  }
}

if (errors.length > 0) {
  console.error(`content:check FALLÓ con ${errors.length} problema(s):`)
  for (const error of errors) console.error(` - ${error}`)
  process.exit(1)
}

console.log(
  `content:check OK — ${projects.length} proyectos, ${services.length} servicios, ${routeMeta.length} rutas${strict ? ' (modo estricto)' : ''}`,
)
