import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'

export function ContactSection({
  title,
  description,
  availability,
  cvPath,
  cvFileName,
}: {
  title: string
  description: string
  availability: string
  cvPath: string
  cvFileName: string
}) {
  return (
    <section aria-labelledby="contacto-titulo">
      <Container className="my-auto py-12 sm:py-16">
        <div className="relative overflow-hidden rounded-card-lg border border-line bg-surface p-6 sm:p-10">
          <span aria-hidden="true" className="absolute left-6 top-0 h-0.5 w-12 bg-accent-text" />
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Contacto</p>
          <h2
            id="contacto-titulo"
            className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
          >
            {title}
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">{description}</p>

          <p className="mt-6 inline-flex max-w-full items-start gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-xs leading-relaxed text-ink-muted">
            <span aria-hidden="true" className="pulse-dot mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-text" />
            <span>{availability}</span>
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink href="/contacto/">Escribirme</ButtonLink>
            <a
              href={cvPath}
              download={cvFileName}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text underline decoration-1 underline-offset-4 hover:decoration-2"
            >
              Descargar CV en PDF
            </a>
          </div>
        </div>
      </Container>
    </section>
  )
}
