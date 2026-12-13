import { useParams } from 'react-router-dom'
import { Seo } from '@/components/seo/Seo'
import { ProjectDetailView } from '@/components/sections/projects/ProjectDetailView'
import { getProjectBySlug, sortedProjects } from '@/content/projects'
import { site } from '@/content/site'
import NotFoundPage from '@/pages/not-found/NotFoundPage'

export default function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const project = slug ? getProjectBySlug(slug) : undefined

  if (!project) {
    return <NotFoundPage />
  }

  const list = sortedProjects()
  const index = list.findIndex((item) => item.slug === project.slug)
  const previous = index > 0 ? list[index - 1] : undefined
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined

  return (
    <>
      <Seo
        title={`${project.title} — ${site.name}`}
        description={project.summary}
        path={`/proyectos/${project.slug}/`}
        ogType="article"
      />
      <ProjectDetailView project={project} previous={previous} next={next} />
    </>
  )
}
