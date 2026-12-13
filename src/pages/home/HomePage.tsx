import { Link } from 'react-router-dom'
import { JsonLd } from '@/components/seo/JsonLd'
import { Seo } from '@/components/seo/Seo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { profile } from '@/content/profile'
import { projects, sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'
import { services } from '@/content/services'
import { site } from '@/content/site'
import { siteUrl } from '@/lib/seo'

const meta = getRouteMeta('/')

export default function HomePage() {
  const featured = sortedProjects()
    .filter((project) => project.featured)
    .slice(0, 2)
  const list = featured.length > 0 ? featured : sortedProjects().slice(0, 2)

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

      <section className="border-b border-line">
        <Container className="py-16 sm:py-24">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            {profile.role} · {profile.location}
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            {profile.name}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted sm:text-xl">
            {profile.valueProposition}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/proyectos/">Ver proyectos</ButtonLink>
            <ButtonLink href="/contacto/?motivo=other" variant="secondary">
              Hablemos
            </ButtonLink>
            <a
              href={site.cvPath}
              download={site.cvFileName}
              className="text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2"
            >
              Descargar CV en PDF
            </a>
          </div>

          <p className="mt-6 font-mono text-xs text-ink-muted">{profile.availability}</p>
        </Container>
      </section>

      <section aria-labelledby="enfoque" className="border-b border-line">
        <Container className="py-14">
          <h2 id="enfoque" className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
            Cómo trabajo
          </h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-3">
            {profile.approach.map((item, index) => (
              <li key={item} className="border-t-2 border-accent pt-4">
                <span className="font-mono text-xs text-ink-muted">0{index + 1}</span>
                <p className="mt-2 text-sm leading-relaxed text-ink">{item}</p>
              </li>
            ))}
          </ul>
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
            <Link to="/proyectos/" className="text-sm font-semibold text-accent-text">
              Ver los {projects.length} proyectos →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {list.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="servicios" className="border-t border-line bg-surface">
        <Container className="py-14">
          <h2 id="servicios" className="text-2xl font-semibold tracking-tight text-ink">
            Servicios
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Trabajo acotado, con alcance y entregables definidos antes de empezar.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {services.map((service) => (
              <li key={service.id} className="border border-line bg-canvas p-5">
                <h3 className="text-base font-semibold text-ink">{service.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{service.audience}</p>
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

      <section aria-labelledby="contacto-home" className="border-t border-line">
        <Container className="py-14">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="contacto-home" className="text-2xl font-semibold tracking-tight text-ink">
                ¿Buscas a alguien para tu equipo o un proyecto?
              </h2>
              <p className="mt-2 max-w-xl text-sm text-ink-muted">
                Cuéntame el contexto y el plazo. Respondo por correo con una propuesta concreta.
              </p>
            </div>
            <ButtonLink href="/contacto/">Escribirme</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  )
}
