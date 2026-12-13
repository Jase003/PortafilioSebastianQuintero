import { Seo } from '@/components/seo/Seo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { ServiceIcon } from '@/components/ui/ServiceIcon'
import { getRouteMeta } from '@/content/route-meta'
import { services } from '@/content/services'

const meta = getRouteMeta('/servicios/')

export default function ServicesPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <Container className="py-14">
        <header className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Trabajo acotado</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Servicios
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            Cuatro formas concretas de trabajar juntos. Cada servicio define qué incluye, qué no
            incluye y cómo se entrega antes de empezar.
          </p>
        </header>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {services.map((service) => (
            <article
              key={service.id}
              id={service.id}
              aria-labelledby={`servicio-${service.id}`}
              className="service-card lift flex h-full flex-col rounded-card border border-line bg-surface p-6 hover:border-line-strong lg:p-8"
            >
              <div className="flex items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-line bg-canvas text-ink">
                  <ServiceIcon id={service.id} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 id={`servicio-${service.id}`} className="text-xl font-semibold text-ink">
                      {service.name}
                    </h2>
                    <p className="font-mono text-xs text-ink-muted">{service.timeframe}</p>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{service.audience}</p>
                </div>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                    Incluye
                  </h3>
                  <ul className="mt-2 space-y-1 text-sm text-ink">
                    {service.includes.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden="true" className="text-accent-text">
                          +
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                    No incluye
                  </h3>
                  <ul className="mt-2 space-y-1 text-sm text-ink-muted">
                    {service.excludes.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span aria-hidden="true">−</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                  Proceso
                </h3>
                <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink">
                  {service.process.map((step, index) => (
                    <li key={step} className="flex items-center gap-2">
                      <span className="font-mono text-xs text-ink-muted">{index + 1}.</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <p className="text-sm text-ink-muted">{service.priceNote}</p>
                <ButtonLink
                  href={`/contacto/?motivo=freelance&servicio=${service.id}`}
                  variant="secondary"
                >
                  Consultar {service.name.toLowerCase()}
                </ButtonLink>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </>
  )
}
