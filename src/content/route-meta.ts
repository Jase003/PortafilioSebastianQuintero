import type { RouteMeta } from './types'
import { site } from './site'

const SITE_NAME = site.name

export const routeMeta: RouteMeta[] = [
  {
    path: '/',
    title: `${SITE_NAME} — Desarrollador web`,
    description:
      'Portafolio de Sebastián Quintero, estudiante de ingeniería y desarrollador web. Proyectos documentados, servicios y contacto.',
    changefreq: 'monthly',
    priority: 1,
  },
  {
    path: '/proyectos/',
    title: `Proyectos — ${SITE_NAME}`,
    description:
      'Casos de estudio con problema, rol, decisiones técnicas y resultado verificable de cada proyecto.',
    changefreq: 'monthly',
    priority: 0.9,
  },
  {
    path: '/sobre-mi/',
    title: `Sobre mí — ${SITE_NAME}`,
    description:
      'Formación, habilidades y enfoque de trabajo de Sebastián Quintero como desarrollador web en formación.',
    changefreq: 'yearly',
    priority: 0.7,
  },
  {
    path: '/servicios/',
    title: `Servicios — ${SITE_NAME}`,
    description:
      'Landing pages, sitios estáticos, auditorías de rendimiento y accesibilidad, y corrección de bugs frontend.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: '/contacto/',
    title: `Contacto — ${SITE_NAME}`,
    description:
      'Escribe para oportunidades de empleo, prácticas o proyectos freelance. Respuesta por correo electrónico.',
    changefreq: 'yearly',
    priority: 0.8,
  },
  {
    path: '/privacidad/',
    title: `Privacidad — ${SITE_NAME}`,
    description:
      'Cómo se tratan los datos enviados desde el formulario de contacto, finalidad, conservación y derechos del titular.',
    changefreq: 'yearly',
    priority: 0.3,
  },
]

/** Devuelve los metadatos de una ruta pública o falla en build si faltan. */
export function getRouteMeta(path: string): RouteMeta {
  const meta = routeMeta.find((item) => item.path === path)
  if (!meta) throw new Error(`route-meta: no hay metadatos para "${path}"`)
  return meta
}
