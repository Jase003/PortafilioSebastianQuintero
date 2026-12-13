import type { Project } from '../types'

export const proyectoAcademico1: Project = {
  slug: 'proyecto-academico-1',
  title: 'Proyecto académico 1 — [PENDIENTE]',
  summary:
    '[PENDIENTE] Resumen de una línea con el problema y el resultado. Máximo 160 caracteres.',
  featured: true,
  year: 2026,
  type: 'academico',
  technologies: ['React', 'TypeScript', 'CSS'],
  sections: {
    problem:
      '[PENDIENTE] Describe el problema real del proyecto: quién lo usaba, qué no podía hacer y por qué importaba. Evita hablar de la solución en esta sección.',
    role:
      '[PENDIENTE] Explica tu rol concreto y qué decisiones estaban bajo tu responsabilidad, sin atribuirte el trabajo de otras personas.',
    decisions:
      '[PENDIENTE] Enumera dos o tres decisiones técnicas con sus alternativas descartadas y el motivo. Incluye los compromisos que aceptaste.',
    result:
      '[PENDIENTE] Resultado verificable: enlace, captura o medición obtenida. No inventes métricas ni clientes.',
    learnings:
      '[PENDIENTE] Qué harías diferente y qué aprendiste. Un caso honesto convence más que uno perfecto.',
  },
}
