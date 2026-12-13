import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { profile } from '@/content/profile'
import { getRouteMeta } from '@/content/route-meta'
import { site } from '@/content/site'

const meta = getRouteMeta('/sobre-mi/')

export default function AboutPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-[1fr_240px]">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Perfil</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Sobre mí
            </h1>

            <div className="mt-6 max-w-2xl space-y-4 text-base leading-relaxed text-ink-muted">
              <p>
                Soy {profile.name}, {profile.role.toLowerCase()}. Estudio{' '}
                <strong className="font-semibold text-ink">{profile.program}</strong> en{' '}
                <strong className="font-semibold text-ink">{profile.university}</strong> (
                {profile.semester}).
              </p>
              <p>
                Me interesa el desarrollo web entendido como oficio: interfaces que se entienden sin
                explicación, código que otra persona puede mantener y decisiones documentadas con su
                motivo. Estoy en formación y prefiero decirlo: lo que muestro son proyectos reales
                con su contexto, no experiencia inflada.
              </p>
              <p>
                {profile.availability}. Trabajo de forma remota desde {profile.location}.
              </p>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-12">
            <section aria-labelledby="formacion" className="rounded-card border border-line bg-surface p-6 lg:col-span-5">
              <h2 id="formacion" className="text-xl font-semibold tracking-tight text-ink">
                Formación
              </h2>
              <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
                <div className="flex flex-wrap justify-between gap-2 py-3">
                  <dt className="font-medium text-ink">Programa</dt>
                  <dd className="text-ink-muted">{profile.program}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 py-3">
                  <dt className="font-medium text-ink">Institución</dt>
                  <dd className="text-ink-muted">{profile.university}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 py-3">
                  <dt className="font-medium text-ink">Semestre</dt>
                  <dd className="text-ink-muted">{profile.semester}</dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="habilidades" className="rounded-card border border-line bg-surface p-6 lg:col-span-7">
              <h2 id="habilidades" className="text-xl font-semibold tracking-tight text-ink">
                Habilidades
              </h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-3">
                {profile.skills.map((group) => (
                  <div key={group.area}>
                    <h3 className="text-sm font-semibold text-ink">{group.area}</h3>
                    <ul className="mt-2 space-y-1 text-sm text-ink-muted">
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="enfoque-trabajo" className="rounded-card border border-line bg-surface p-6 lg:col-span-12">
              <h2 id="enfoque-trabajo" className="text-xl font-semibold tracking-tight text-ink">
                Enfoque de trabajo
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-muted">
                {profile.approach.map((item) => (
                  <li key={item} className="border-l-2 border-accent-text pl-4">
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            </div>

            <div className="mt-10">
              <a
                href={site.cvPath}
                download={site.cvFileName}
                className="lift inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover"
              >
                Descargar CV en PDF
              </a>
            </div>
          </div>

          <aside aria-label="Fotografía" className="order-first md:order-last">
            <div className="flex aspect-[4/5] w-full max-w-[240px] items-center justify-center rounded-card border border-line bg-surface">
              <span className="font-mono text-xs text-ink-muted">[PENDIENTE: fotografía]</span>
            </div>
          </aside>
        </div>
      </Container>
    </>
  )
}
