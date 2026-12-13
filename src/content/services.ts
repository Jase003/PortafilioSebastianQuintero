import type { Service } from './types'

/**
 * Catálogo acotado: solo servicios que el autor puede entregar hoy.
 * Los plazos y criterios de precio requieren confirmación antes de publicar.
 */
export const services: Service[] = [
  {
    id: 'landing-page',
    name: 'Landing page',
    audience: 'Profesionales y pequeños negocios que necesitan una página de presentación clara.',
    includes: [
      'Una página con secciones de presentación, oferta y contacto',
      'Diseño responsive desde 320 px',
      'Metadatos, Open Graph y formulario de contacto',
    ],
    excludes: ['Gestión de contenidos', 'Campañas publicitarias', 'Copywriting avanzado'],
    process: ['Brief y objetivos', 'Propuesta de estructura', 'Construcción y ajustes', 'Publicación'],
    timeframe: '[PENDIENTE: plazo estimado]',
    priceNote: 'Cotización por proyecto, según alcance y número de secciones.',
  },
  {
    id: 'sitio-estatico',
    name: 'Sitio estático multipágina',
    audience: 'Negocios que necesitan presencia web rápida, sin base de datos ni panel.',
    includes: [
      'Hasta cinco páginas con navegación accesible',
      'Build estático optimizado y despliegue documentado',
      'SEO técnico: sitemap, canonical y datos estructurados',
    ],
    excludes: ['Área privada de usuarios', 'Ventas en línea', 'Integraciones de terceros'],
    process: ['Definición de páginas', 'Contenido y estructura', 'Implementación', 'Revisión y entrega'],
    timeframe: '[PENDIENTE: plazo estimado]',
    priceNote: 'Cotización por proyecto; el contenido lo aporta el cliente.',
  },
  {
    id: 'rendimiento-accesibilidad',
    name: 'Auditoría de rendimiento y accesibilidad',
    audience: 'Equipos con un sitio existente que necesitan evidencia antes de una entrega.',
    includes: [
      'Medición de Core Web Vitals en móvil',
      'Revisión WCAG 2.2 AA con hallazgos priorizados',
      'Informe con impacto, causa y recomendación',
    ],
    excludes: ['Implementación de las correcciones', 'Pruebas con usuarios reales'],
    process: ['Alcance y rutas', 'Medición y revisión', 'Informe y sesión de cierre'],
    timeframe: '[PENDIENTE: plazo estimado]',
    priceNote: 'Precio por alcance: número de rutas y profundidad de la revisión.',
  },
  {
    id: 'correccion-de-bugs',
    name: 'Corrección de bugs frontend',
    audience: 'Equipos pequeños con defectos concretos en HTML, CSS o JavaScript.',
    includes: [
      'Diagnóstico reproducible del defecto',
      'Corrección con prueba que evite la regresión',
      'Nota técnica del cambio',
    ],
    excludes: ['Refactorizaciones completas', 'Migraciones de framework'],
    process: ['Reproducción', 'Diagnóstico', 'Corrección y verificación'],
    timeframe: '[PENDIENTE: plazo estimado]',
    priceNote: 'Precio por bloque de trabajo, con alcance acordado antes de empezar.',
  },
]
