import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { Project } from '@/content/types'
import { ProjectCard } from './ProjectCard'

const project: Project = {
  slug: 'proyecto-de-prueba',
  title: 'Proyecto de prueba',
  summary: 'Resumen de prueba con la longitud mínima exigida por el esquema.',
  featured: true,
  year: 2026,
  type: 'academico',
  technologies: ['React', 'TypeScript'],
  sections: {
    problem: 'Problema de prueba con suficiente longitud para validar el contenido del caso.',
    role: 'Rol de prueba con suficiente longitud para validar el contenido del caso.',
    decisions: 'Decisiones de prueba con suficiente longitud para validar el contenido del caso.',
    result: 'Resultado verificable de prueba.',
    learnings: 'Aprendizajes de prueba.',
  },
}

describe('ProjectCard', () => {
  it('muestra título, resumen, tecnologías y enlace al caso de estudio', () => {
    render(
      <MemoryRouter>
        <ProjectCard project={project} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Proyecto de prueba' })).toBeInTheDocument()
    expect(screen.getByText(/Resumen de prueba/)).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /ver caso de estudio/i })[0]).toHaveAttribute(
      'href',
      '/proyectos/proyecto-de-prueba/',
    )
  })
})
