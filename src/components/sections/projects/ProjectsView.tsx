import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { SectionHeader } from '@/components/ui/SectionHeader'
import type { Project, ProjectType } from '@/content/types'

export type ProjectFilter = 'todos' | ProjectType

export function ProjectsView({
  filter,
  filters,
  projects,
  visible,
  onFilterChange,
  onReset,
}: {
  filter: ProjectFilter
  filters: { value: ProjectFilter; label: string }[]
  projects: Project[]
  visible: Project[]
  onFilterChange: (value: ProjectFilter) => void
  onReset: () => void
}) {
  return (
    <Container className="py-14">
      <SectionHeader
        eyebrow="Trabajo"
        title="Proyectos"
        level="h1"
        titleClassName="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        description="Cada caso documenta el problema, mi rol, las decisiones técnicas y el resultado verificable. Los borradores marcados como pendientes se completan antes de publicar."
        descriptionClassName="mt-4 text-base leading-relaxed text-ink-muted"
        className="max-w-2xl"
      />

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="filtro-tipo" className="text-sm font-medium text-ink">
            Filtrar por tipo
          </label>
          <select
            id="filtro-tipo"
            value={filter}
            onChange={(event) => onFilterChange(event.target.value as ProjectFilter)}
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
            onClick={onReset}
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
  )
}
