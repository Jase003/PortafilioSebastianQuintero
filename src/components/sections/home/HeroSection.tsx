import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import type { Profile } from '@/content/types'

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

const stack = ['React', 'Node.js', 'JS', 'MySQL']

export function HeroSection({
  profile,
  cvPath,
  cvFileName,
}: {
  profile: Profile
  cvPath: string
  cvFileName: string
}) {
  return (
    <section aria-labelledby="inicio-titulo">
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
              href={cvPath}
              download={cvFileName}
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
            {stack.map((tech) => (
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
  )
}
