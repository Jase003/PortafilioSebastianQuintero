import type { Project } from '../types'

export const proyectoAcademico2: Project = {
  slug: 'proyecto-academico-2',
  title: 'Proyecto académico 2 — [PENDIENTE]',
  summary:
    '[PENDIENTE] Segundo caso de estudio. Si el material aún no está listo, mantén este borrador sin publicar.',
  featured: false,
  year: 2026,
  type: 'academico',
  technologies: ['Node.js', 'PostgreSQL'],
  sections: {
    problem:
      '[PENDIENTE] Contexto del problema, usuarios afectados y restricciones del enunciado o del cliente.',
    role:
      '[PENDIENTE] Tu responsabilidad real dentro del equipo y las partes que no desarrollaste.',
    decisions:
      '[PENDIENTE] Decisiones de modelado de datos, validación o seguridad, con las alternativas que evaluaste.',
    result:
      '[PENDIENTE] Qué quedó funcionando y cómo se comprueba. Enlaza el repositorio cuando sea público.',
    learnings:
      '[PENDIENTE] Aprendizajes y deuda técnica pendiente, explicados sin excusas.',
  },
}
