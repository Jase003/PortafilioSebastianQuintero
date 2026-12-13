/* eslint-disable jsx-a11y/no-redundant-roles */
import { Link } from 'react-router-dom'
import type { Project } from '@/content/types'
import { formatYear } from '@/lib/format'

const typeLabel: Record<Project['type'], string> = {
  academico: 'Académico',
  personal: 'Personal',
  profesional: 'Profesional',
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="lift flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface hover:border-line-strong">
      <div aria-hidden="true" className="project-visual" />

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted">
          <span>{typeLabel[project.type]}</span>
          <span aria-hidden="true">·</span>
          <span>{formatYear(project.year)}</span>
          {project.featured ? (
            <span className="rounded-full border border-accent-text px-2 py-0.5 text-accent-text">
              Destacado
            </span>
          ) : null}
        </div>

        <h2 className="mt-3 text-lg font-semibold leading-snug text-ink">
          <Link
            to={`/proyectos/${project.slug}/`}
            className="inline-flex min-h-11 items-center text-ink no-underline hover:underline"
          >
            {project.title}
          </Link>
        </h2>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{project.summary}</p>

        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tecnologías" role="list">
          {project.technologies.map((tech) => (
            <li
              key={tech}
              className="rounded-full border border-line bg-canvas px-3 py-1 font-mono text-xs text-ink-muted"
            >
              {tech}
            </li>
          ))}
        </ul>

        <Link
          to={`/proyectos/${project.slug}/`}
          className="mt-5 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text"
        >
          Ver caso de estudio
          <span aria-hidden="true">→</span>
          <span className="sr-only">: {project.title}</span>
        </Link>
      </div>
    </article>
  )
}
