import type { Profile } from './types'

/**
 * Contenido editable por el autor.
 * Los campos con "[PENDIENTE]" deben reemplazarse por datos reales antes de publicar.
 */
export const profile: Profile = {
  name: 'Sebastián Quintero',
  role: 'Desarrollador web · Estudiante de ingeniería',
  valueProposition:
    'Transformo ideas de negocio en aplicaciones web rápidas, modernas y rentables. Combino criterio de ingeniería con React y Node.js para entregarte un producto sólido y escalable.',
  location: '[Bogotá, Colombia]',
  university: 'CUN: Corporación Unificada Nacional de Educación Superior',
  program: 'Ingeniería de sistemas',
  semester: '6° Semestre',
  availability: 'Proyectos freelance a medida, aplicaciones web y colaboraciones remotas.',
  links: [],
  skills: [
    {
      area: 'Frontend',
      items: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Diseño Responsivo', 'Tailwind CSS (en aprendizaje)'],
    },
    {
      area: 'Backend y Datos',
      items: ['Node.js', 'MySQL (phpMyAdmin)', 'Consumo de APIs REST'],
    },
    {
      area: 'Despliegue y Herramientas',
      items: ['Hostinger (Despliegue y cPanel)', 'Vite', 'Git y GitHub', 'Bases de C#'],
    },
  ],
  approach: [
    'Empiezo por el problema y los criterios de aceptación, no por el componente.',
    'Prefiero una solución simple que se pueda mantener a una arquitectura que impresione y envejezca mal.',
    'La accesibilidad y el rendimiento se verifican con evidencia, no se prometen en el README.',
  ],
}
