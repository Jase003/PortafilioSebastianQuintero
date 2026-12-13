import { Link, useParams } from 'react-router-dom'
import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { getProjectBySlug, sortedProjects } from '@/content/projects'
import { site } from '@/content/site'
import { formatYear } from '@/lib/format'
import NotFoundPage from '@/pages/not-found/NotFoundPage'

const typeLabel: Record<string, string> = {
  academico: 'Proyecto académico',
  personal: 'Proyecto personal',
  profesional: 'Proyecto profesional',
}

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

  const path = `/proyectos/${project.slug}/`
  const description = project.summary

  const sections = [
    { id: 'problema', title: 'Contexto y problema', body: project.sections.problem },
    { id: 'rol', title: 'Mi rol y responsabilidad', body: project.sections.role },
    { id: 'decisiones', title: 'Decisiones y alternativas', body: project.sections.decisions },
    { id: 'resultado', title: 'Resultado', body: project.sections.result },
    { id: 'aprendizajes', title: 'Aprendizajes', body: project.sections.learnings },
  ]

  return (
    <>
      <Seo
        title={`${project.title} — ${site.name}`}
        description={description}
        path={path}
        ogType="article"
      />
      <Container className="py-14">
        <nav aria-label="Migas de pan" className="font-mono text-xs text-ink-muted">
          <Link to="/" className="text-ink-muted">
            Inicio
          </Link>{' '}
          /{' '}
          <Link to="/proyectos/" className="text-ink-muted">
            Proyectos
          </Link>{' '}
          / <span aria-current="page">{project.slug}</span>
        </nav>

        <header className="mt-6 max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            {typeLabel[project.type]} · {formatYear(project.year)}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
            {project.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">{project.summary}</p>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tecnologías utilizadas">
            {project.technologies.map((tech) => (
              <li
                key={tech}
                className="rounded-[2px] border border-line px-2 py-1 font-mono text-[11px] text-ink-muted"
              >
                {tech}
              </li>
            ))}
          </ul>

          {project.repositoryUrl || project.demoUrl ? (
            <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
              {project.repositoryUrl ? (
                <a href={project.repositoryUrl} rel="noopener noreferrer" target="_blank">
                  Repositorio →
                </a>
              ) : null}
              {project.demoUrl ? (
                <a href={project.demoUrl} rel="noopener noreferrer" target="_blank">
                  Demo en vivo →
                </a>
              ) : null}
            </div>
          ) : (
            <p className="mt-6 font-mono text-xs text-ink-muted">
              [PENDIENTE: enlaces a repositorio y demo]
            </p>
          )}
        </header>

        <div className="mt-12 max-w-3xl">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id} className="mt-10 first:mt-0">
              <h2 id={section.id} className="text-xl font-semibold tracking-tight text-ink">
                {section.title}
              </h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-muted">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <nav aria-label="Otros proyectos" className="mt-16 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
          {previous ? (
            <Link to={`/proyectos/${previous.slug}/`} className="text-sm font-semibold">
              ← {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/proyectos/${next.slug}/`} className="text-sm font-semibold">
              {next.title} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </Container>
    </>
  )
}
