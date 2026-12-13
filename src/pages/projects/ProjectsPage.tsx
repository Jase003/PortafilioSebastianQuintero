import { useMemo, useState } from 'react'
import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'
import type { ProjectType } from '@/content/types'

const meta = getRouteMeta('/proyectos/')

const filters: { value: 'todos' | ProjectType; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'academico', label: 'Académicos' },
  { value: 'personal', label: 'Personales' },
  { value: 'profesional', label: 'Profesionales' },
]

export default function ProjectsPage() {
  const [filter, setFilter] = useState<'todos' | ProjectType>('todos')
  const projects = useMemo(() => sortedProjects(), [])

  const visible = useMemo(
    () => (filter === 'todos' ? projects : projects.filter((project) => project.type === filter)),
    [filter, projects],
  )

  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <Container className="py-14">
        <header className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Trabajo</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Proyectos
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            Cada caso documenta el problema, mi rol, las decisiones técnicas y el resultado
            verificable. Los borradores marcados como pendientes se completan antes de publicar.
          </p>
        </header>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="filtro-tipo" className="text-sm font-medium text-ink">
              Filtrar por tipo
            </label>
            <select
              id="filtro-tipo"
              value={filter}
              onChange={(event) => setFilter(event.target.value as 'todos' | ProjectType)}
              className="control min-h-11 rounded-control border border-line-strong bg-surface px-4 py-2.5 text-base text-ink"
            >
              {filters.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <p role="status" className="text-sm text-ink-muted">
            {visible.length} {visible.length === 1 ? 'proyecto' : 'proyectos'} en esta vista
          </p>
        </div>

        {visible.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {visible.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-card border border-line bg-surface p-8">
            <h2 className="text-lg font-semibold text-ink">No hay proyectos con ese filtro</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Prueba con otro tipo de proyecto o vuelve a la lista completa.
            </p>
            <button
              type="button"
              onClick={() => setFilter('todos')}
              className="control mt-4 inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas"
            >
              Limpiar filtro
            </button>
          </div>
        )}

        {projects.length < 2 ? (
          <p className="mt-10 rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-4 text-sm text-ink-muted">
            Portafolio en construcción: los casos disponibles se publican a medida que el material
            esté verificado.
          </p>
        ) : null}
      </Container>
    </>
  )
}
