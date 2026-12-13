/* eslint-disable jsx-a11y/no-redundant-roles */
import { Link } from 'react-router-dom'
import { JsonLd } from '@/components/seo/JsonLd'
import { Seo } from '@/components/seo/Seo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { ProjectCard } from '@/components/ui/ProjectCard'
import { profile } from '@/content/profile'
import { projects, sortedProjects } from '@/content/projects'
import { getRouteMeta } from '@/content/route-meta'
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
  { content: <>objetivo: &apos;resultados reales&apos;,</> },
  { content: <>stack: [&apos;React&apos;, &apos;Node.js&apos;, &apos;JS&apos;, &apos;MySQL&apos;],</> },
  { content: <>creando: &apos;sueños&apos;</> },
  { content: <>{"}"}</> },
]

function SectionArrow({ href, dir, label }: { href: string; dir: 'up' | 'down'; label: string }) {
  return (
    <a
      href={href}
      aria-label={label}
      className="control inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink no-underline hover:border-ink"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dir === 'down' ? <path d="M12 4v16M5 13l7 7 7-7" /> : <path d="M12 20V4M5 11l7-7 7 7" />}
      </svg>
    </a>
  )
}

function SectionNav({
  previous,
  next,
}: {
  previous?: { href: string; label: string }
  next?: { href: string; label: string }
}) {
  return (
    <nav
      aria-label="Navegación entre secciones"
      className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 sm:right-5"
    >
      {previous ? (
        <SectionArrow
          href={previous.href}
          dir="up"
          label={`Ir a la sección anterior: ${previous.label}`}
        />
      ) : null}
      {next ? (
        <SectionArrow
          href={next.href}
          dir="down"
          label={`Ir a la sección siguiente: ${next.label}`}
        />
      ) : null}
    </nav>
  )
}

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

      {/* 01 · Inicio */}
      <section id="inicio" aria-labelledby="inicio-titulo" className="relative flex min-h-[calc(100dvh-var(--header-height))] flex-col border-none items-center">
        <Container className="hero-grid my-auto grid gap-8 py-12 sm:py-16 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
              {profile.role} · {profile.location}
            </p>
            <h1
              id="inicio-titulo"
              className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-6xl"
            >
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

          <div aria-hidden="true" className="mx-auto hidden w-full max-w-md lg:col-span-5 lg:mx-0 lg:block">
            <div className="overflow-hidden rounded-card-lg border border-line bg-surface shadow-elevated">
              <div className="flex h-10 items-center gap-2 border-b border-line bg-canvas px-4">
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="ml-2 font-mono text-xs text-ink-muted">enfoque.js</span>
              </div>
              <pre className="overflow-hidden whitespace-pre-wrap break-words p-4 font-mono text-xs leading-6 text-ink sm:p-6">
                {codeLines.map((line, index) => (
                  <span key={index} className="block">
                    {line.content}
                  </span>
                ))}
              </pre>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['React', 'Node.js', 'JS', 'MySQL'].map((tech) => (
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
        <SectionNav next={{ href: '#experiencia', label: 'Experiencia' }} />
      </section>

      {/* 02 · Experiencia */}
      <section
        id="experiencia"
        aria-labelledby="experiencia-titulo"
        className="relative flex min-h-[calc(100dvh-var(--header-height))] flex-col items-center"
      >
        <Container className="my-auto py-12 sm:py-16">
          <h2 id="experiencia-titulo" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Experiencia
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Cómo trabajo y qué puedes esperar de un proyecto conmigo.
          </p>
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
        <SectionNav previous={{ href: '#inicio', label: 'Inicio' }} next={{ href: '#proyectos', label: 'Proyectos' }} />
      </section>

      {/* 03 · Proyectos */}
      <section
        id="proyectos"
        aria-labelledby="proyectos-titulo"
        className="relative flex min-h-[calc(100dvh-var(--header-height))] flex-col items-center pt-8"
      >
        <Container className="my-auto py-12 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="proyectos-titulo" className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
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
            <div className="mt-8 rounded-card border border-line bg-canvas p-8">
              <p className="text-sm text-ink-muted">
                Portafolio en construcción: estoy publicando los primeros casos de estudio.
              </p>
              <Link to="/servicios/" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold">
                Ver servicios
              </Link>
            </div>
          )}
        </Container>
        <SectionNav previous={{ href: '#experiencia', label: 'Experiencia' }} next={{ href: '#contacto', label: 'Contacto' }} />
      </section>

      {/* 04 · Contacto */}
      <section
        id="contacto"
        aria-labelledby="contacto-titulo"
        className="relative flex min-h-[calc(100dvh-var(--header-height))] flex-col justify-center items-center"
      >
        <Container className="my-auto py-12 sm:py-16">
          <div className="relative overflow-hidden rounded-card-lg border border-line bg-surface p-6 sm:p-10">
            <span aria-hidden="true" className="absolute left-6 top-0 h-0.5 w-12 bg-accent-text" />
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Contacto</p>
            <h2
              id="contacto-titulo"
              className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
            >
              ¿Buscas a alguien para tu equipo o un proyecto?
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
              Cuéntame el contexto y el plazo. Respondo por correo con una propuesta concreta.
            </p>

            <p className="mt-6 inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-xs leading-relaxed text-ink-muted">
              <span aria-hidden="true" className="pulse-dot mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-text" />
              <span>{profile.availability}</span>
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <ButtonLink href="/contacto/">Escribirme</ButtonLink>
              <a
                href={site.cvPath}
                download={site.cvFileName}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2"
              >
                Descargar CV en PDF
              </a>
            </div>
          </div>
        </Container>
        <SectionNav previous={{ href: '#proyectos', label: 'Proyectos' }} />
      </section>
    </>
  )
}
