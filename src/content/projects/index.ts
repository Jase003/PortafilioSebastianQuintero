import { proyectoAcademico1 } from './proyecto-academico-1'
import { proyectoAcademico2 } from './proyecto-academico-2'
import type { Project } from '../types'

/** Registro único de proyectos. Añadir un proyecto = crear el archivo y registrarlo aquí. */
export const projects: Project[] = [proyectoAcademico1, proyectoAcademico2]

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug)
}

export function sortedProjects(): Project[] {
  return [...projects].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    return b.year - a.year
  })
}
