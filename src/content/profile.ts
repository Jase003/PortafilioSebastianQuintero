import type { Profile } from './types'

/**
 * Contenido editable por el autor.
 * Los campos con "[PENDIENTE]" deben reemplazarse por datos reales antes de publicar.
 */
export const profile: Profile = {
  name: 'Sebastián Quintero',
  role: 'Desarrollador web · Estudiante de ingeniería',
  valueProposition:
    'Construyo interfaces web accesibles, rápidas y mantenibles. Documento cada decisión para que el trabajo se pueda revisar, no solo mirar. [PENDIENTE: propuesta definitiva]',
  location: '[PENDIENTE: ciudad, Colombia]',
  university: '[PENDIENTE: universidad]',
  program: '[PENDIENTE: programa académico]',
  semester: '[PENDIENTE: semestre en curso]',
  availability: 'Disponible para prácticas, primer empleo y proyectos freelance acotados',
  links: [],
  skills: [
    {
      area: 'Frontend',
      items: ['React', 'TypeScript', 'HTML semántico', 'CSS y Tailwind', 'Accesibilidad web'],
    },
    {
      area: 'Calidad',
      items: ['Testing con Vitest', 'Revisión de código', 'Core Web Vitals', 'SEO técnico'],
    },
    {
      area: 'Herramientas',
      items: ['Git y GitHub', 'Vite', 'Node.js', 'Figma'],
    },
  ],
  approach: [
    'Empiezo por el problema y los criterios de aceptación, no por el componente.',
    'Prefiero una solución simple que se pueda mantener a una arquitectura que impresione y envejezca mal.',
    'La accesibilidad y el rendimiento se verifican con evidencia, no se prometen en el README.',
  ],
}
