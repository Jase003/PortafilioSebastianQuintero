export const site = {
  name: 'Sebastián Quintero',
  shortName: 'Portafolio',
  locale: 'es-CO' as const,
  role: 'Desarrollador web',
  nav: [
    { label: 'Inicio', href: '/' },
    { label: 'Proyectos', href: '/proyectos/' },
    { label: 'Sobre mí', href: '/sobre-mi/' },
    { label: 'Servicios', href: '/servicios/' },
    { label: 'Contacto', href: '/contacto/' },
  ],
  cvPath: '/cv/sebastian-quintero-cv.pdf',
  cvFileName: 'Sebastian-Quintero-CV.pdf',
  policyVersion: '2026-12-13',
} as const

export type Site = typeof site
