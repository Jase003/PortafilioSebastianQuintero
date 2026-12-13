import { Link } from 'react-router-dom'
import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import type { Project } from '@/content/types'

export function ProjectsSection({
  title,
  description,
  totalLabel,
  projects,
  emptyText,
}: {
  title: string
  description: string
  totalLabel: string
  projects: Project[]
  emptyText: string
}) {
  return (
    <section aria-labelledby="proyectos-titulo">
      <Container className="my-auto py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="proyectos-titulo" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {title}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ink-muted">{description}</p>
          </div>
          <Link
            to="/proyectos/"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-text"
          >
            {totalLabel}
          </Link>
        </div>

        {projects.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-card border border-line bg-canvas p-8">
            <p className="text-sm text-ink-muted">{emptyText}</p>
            <Link to="/servicios/" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold">
              Ver servicios
            </Link>
          </div>
        )}
      </Container>
    </section>
  )
}
