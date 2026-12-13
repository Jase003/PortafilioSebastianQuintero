import { useMemo, useState } from 'react'
import { Seo } from '@/components/seo/Seo'
import { ProjectsView, type ProjectFilter } from '@/components/sections/projects/ProjectsView'
import { sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'

const meta = getRouteMeta('/proyectos/')

const filters: { value: ProjectFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'academico', label: 'Académicos' },
  { value: 'personal', label: 'Personales' },
  { value: 'profesional', label: 'Profesionales' },
]

export default function ProjectsPage() {
  const [filter, setFilter] = useState<ProjectFilter>('todos')
  const projects = useMemo(() => sortedProjects(), [])
  const visible = useMemo(
    () => (filter === 'todos' ? projects : projects.filter((project) => project.type === filter)),
    [filter, projects],
  )

  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <ProjectsView
        filter={filter}
        filters={filters}
        projects={projects}
        visible={visible}
        onFilterChange={setFilter}
        onReset={() => setFilter('todos')}
      />
    </>
  )
}
