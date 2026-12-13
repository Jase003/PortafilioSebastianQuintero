export {}

interface Check {
  path: string
  status: number
  mustContain?: string
}

const base = (process.env.BASE_URL ?? 'http://localhost:4173').replace(/\/+$/, '')

const checks: Check[] = [
  { path: '/', status: 200, mustContain: '<h1' },
  { path: '/proyectos/', status: 200, mustContain: 'Proyectos' },
  { path: '/proyectos/proyecto-academico-1/', status: 200, mustContain: 'Contexto y problema' },
  { path: '/sobre-mi/', status: 200, mustContain: 'Sobre mí' },
  { path: '/servicios/', status: 200, mustContain: 'Servicios' },
  { path: '/contacto/', status: 200, mustContain: 'política de privacidad' },
  { path: '/privacidad/', status: 200, mustContain: 'Política de privacidad' },
  { path: '/contacto/gracias/', status: 200, mustContain: 'Mensaje enviado' },
  { path: '/ruta-que-no-existe/', status: 404, mustContain: '404' },
  { path: '/sitemap.xml', status: 200, mustContain: '<urlset' },
  { path: '/robots.txt', status: 200, mustContain: 'Sitemap:' },
  { path: '/og/default.png', status: 200 },
  { path: '/theme-init.js', status: 200 },
]

const failures: string[] = []

for (const check of checks) {
  try {
    const response = await fetch(`${base}${check.path}`, { redirect: 'manual' })
    const body = await response.text()
    if (response.status !== check.status) {
      failures.push(`${check.path}: estado ${response.status} (esperado ${check.status})`)
      continue
    }
    if (check.mustContain && !body.includes(check.mustContain)) {
      failures.push(`${check.path}: no contiene "${check.mustContain}"`)
    }
    console.log(`ok ${check.path} → ${response.status}`)
  } catch (error) {
    failures.push(`${check.path}: ${(error as Error).message}`)
  }
}

try {
  const health = await fetch(`${base.replace(/:\d+$/, ':3000')}/api/health`).catch(() => null)
  console.log(
    health
      ? `api/health → ${health.status}`
      : 'api/health no disponible (esperado si el backend no está levantado)',
  )
} catch {
  console.log('api/health no disponible (esperado si el backend no está levantado)')
}

if (failures.length > 0) {
  console.error(`smoke FALLÓ con ${failures.length} problema(s):`)
  for (const failure of failures) console.error(` - ${failure}`)
  process.exit(1)
}

console.log(`smoke OK — ${checks.length} comprobaciones contra ${base}`)
