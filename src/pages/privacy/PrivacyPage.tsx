import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { privacyPolicy } from '@/content/privacy'
import { getRouteMeta } from '@/content/route-meta'
import { formatDate } from '@/lib/format'

const meta = getRouteMeta('/privacidad/')

export default function PrivacyPage() {
  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <Container className="py-14">
        <article className="max-w-3xl">
          <header>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Legal</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Política de privacidad
            </h1>
            <p className="mt-3 text-sm text-ink-muted">
              Versión {privacyPolicy.version} · Última actualización:{' '}
              {formatDate(privacyPolicy.updatedAt)}
            </p>
          </header>

          <div className="prose mt-8">
            <h2>Responsable del tratamiento</h2>
            <p>{privacyPolicy.controller}</p>

            <h2>Finalidad</h2>
            <p>{privacyPolicy.purpose}</p>

            <h2>Datos que se recogen</h2>
            <ul>
              {privacyPolicy.dataCollected.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h2>Base legal</h2>
            <p>{privacyPolicy.legalBasis}</p>

            <h2>Conservación</h2>
            <p>{privacyPolicy.retention}</p>

            <h2>Derechos del titular</h2>
            <p>{privacyPolicy.rights}</p>
            <p>
              Canal para ejercerlos: <strong>{privacyPolicy.contactChannel}</strong>
            </p>

            {privacyPolicy.sections.map((section) => (
              <section key={section.id}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
        </article>
      </Container>
    </>
  )
}
