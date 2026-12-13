/* eslint-disable jsx-a11y/no-redundant-roles */
import { Link } from 'react-router-dom'
import { JsonLd } from '@/components/seo/JsonLd'
import { Seo } from '@/components/seo/Seo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { ServiceIcon } from '@/components/ui/ServiceIcon'
import { profile } from '@/content/profile'
import { projects, sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'
import { services } from '@/content/services'
import { site } from '@/content/site'
import { siteUrl } from '@/lib/seo'

const meta = getRouteMeta('/')

const codeLines = [
  {
    content: (
      <>
        <span className="text-accent-text">const</span> enfoque = {'{'}
      </>
    ),
  },
  { content: <>base: &apos;accesibilidad&apos;,</> },
  { content: <>stack: [&apos;React&apos;, &apos;JS&apos;, &apos;Vite&apos;],</> },
  { content: <>salida: &apos;SSG&apos;,</> },
  { content: <>{"}"}</> },
]

export default function HomePage() {
  const featured = sortedProjects().filter((project) => project.featured)
  const list = featured.length > 0 ? featured.slice(0, 2) : sortedProjects().slice(0, 2)

  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    url: siteUrl,
    image: `${siteUrl}/og/default.png`,
    sameAs: profile.links.map((link) => link.href),
  }

  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <JsonLd data={person} />

      <section className="relative">
        <Container className="hero-grid grid gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
              {profile.role} · {profile.location}
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              {profile.name}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted sm:text-xl">
              {profile.valueProposition}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <ButtonLink href="/proyectos/">Ver proyectos</ButtonLink>
              <ButtonLink href="/contacto/?motivo=other" variant="secondary">
                Hablemos
              </ButtonLink>
              <a
                href={site.cvPath}
                download={site.cvFileName}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2"
              >
                Descargar CV en PDF
              </a>
            </div>

            <p className="mt-6 inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs leading-relaxed text-ink-muted">
              <span aria-hidden="true" className="pulse-dot mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-text" />
              <span>{profile.availability}</span>
            </p>
          </div>

          <div aria-hidden="true" className="mx-auto w-full max-w-md lg:col-span-5 lg:mx-0">
            <div className="overflow-hidden rounded-card-lg border border-line bg-surface shadow-elevated">
              <div className="flex h-10 items-center gap-2 border-b border-line bg-canvas px-4">
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="ml-2 font-mono text-xs text-ink-muted">enfoque.ts</span>
              </div>
              <pre className="overflow-hidden p-4 font-mono text-xs leading-6 text-ink sm:p-6">
                {codeLines.map((line, index) => (
                  <span key={index} className="block">
                    {line.content}
                  </span>
                ))}
              </pre>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['React', 'TypeScript', 'Vite'].map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="enfoque">
        <Container className="py-14">
          <h2 id="enfoque" className="text-2xl font-semibold tracking-tight text-ink">
            Cómo trabajo
          </h2>
          <ol className="mt-8 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-12" role="list">
            {profile.approach.map((item, index) => (
              <li
                key={item}
                className={`lift rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8 ${
                  index === 0 ? 'lg:col-span-5' : index === 1 ? 'lg:col-span-4' : 'md:col-span-2 lg:col-span-3'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas font-mono text-xs text-accent-text"
                >
                  0{index + 1}
                </span>
                <p className="mt-4 text-base leading-relaxed text-ink">{item}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby="proyectos-destacados">
        <Container className="py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="proyectos-destacados" className="text-2xl font-semibold tracking-tight text-ink">
                Proyectos
              </h2>
              <p className="mt-2 max-w-xl text-sm text-ink-muted">
                Casos de estudio con el problema, mi rol y las decisiones técnicas. Sin capturas
                decorativas.
              </p>
            </div>
            <Link
              to="/proyectos/"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-text"
            >
              Ver los {projects.length} proyectos →
            </Link>
          </div>

          {list.length > 0 ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {list.map((project) => (
                <ProjectCard key={project.slug} project={project} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-card border border-line bg-surface p-8">
              <p className="text-sm text-ink-muted">
                Portafolio en construcción: estoy publicando los primeros casos de estudio.
              </p>
              <Link to="/servicios/" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold">
                Ver servicios
              </Link>
            </div>
          )}
        </Container>
      </section>

      <section aria-labelledby="servicios">
        <Container className="py-14">
          <h2 id="servicios" className="text-2xl font-semibold tracking-tight text-ink">
            Servicios
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Trabajo acotado, con alcance y entregables definidos antes de empezar.
          </p>
          <ul className="mt-8 grid list-none gap-5 p-0 md:grid-cols-2" role="list">
            {services.map((service) => (
              <li key={service.id} className="lift rounded-card border border-line bg-surface p-6">
                <div className="flex items-start gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-canvas text-ink">
                    <ServiceIcon id={service.id} />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{service.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{service.audience}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <ButtonLink href="/servicios/" variant="secondary">
              Ver servicios y proceso
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="contacto-home">
        <Container className="py-14">
          <div className="relative overflow-hidden rounded-card-lg border border-line bg-surface p-6 sm:p-8">
            <span aria-hidden="true" className="absolute left-6 top-0 h-0.5 w-12 bg-accent-text" />
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 id="contacto-home" className="text-2xl font-semibold tracking-tight text-ink">
                  ¿Buscas a alguien para tu equipo o un proyecto?
                </h2>
                <p className="mt-2 max-w-xl text-sm text-ink-muted">
                  Cuéntame el contexto y el plazo. Respondo por correo con una propuesta concreta.
                </p>
              </div>
              <ButtonLink href="/contacto/" variant="secondary">
                Escribirme
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
