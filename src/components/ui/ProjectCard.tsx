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
    <article className="flex flex-col border border-line bg-canvas p-5">
      <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
        <span>{typeLabel[project.type]}</span>
        <span aria-hidden="true">·</span>
        <span>{formatYear(project.year)}</span>
        {project.featured ? (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-accent-text">Destacado</span>
          </>
        ) : null}
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug text-ink">
        <Link to={`/proyectos/${project.slug}/`} className="text-ink no-underline hover:underline">
          {project.title}
        </Link>
      </h2>

      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{project.summary}</p>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tecnologías">
        {project.technologies.map((tech) => (
          <li
            key={tech}
            className="rounded-[2px] border border-line px-2 py-1 font-mono text-[11px] text-ink-muted"
          >
            {tech}
          </li>
        ))}
      </ul>

      <Link
        to={`/proyectos/${project.slug}/`}
        className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-accent-text"
      >
        Ver caso de estudio
        <span aria-hidden="true">→</span>
      </Link>
    </article>
  )
}
