import { Container } from '@/components/ui/Container'
import { formatDate } from '@/lib/format'
import type { PrivacyPolicy } from '@/content/types'

export function PrivacyView({ policy }: { policy: PrivacyPolicy }) {
  return (
    <Container className="py-14">
      <article className="max-w-3xl">
        <header>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Legal</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Política de privacidad
          </h1>
          <p className="mt-3 text-sm text-ink-muted">
            Versión {policy.version} · Última actualización: {formatDate(policy.updatedAt)}
          </p>
        </header>

        <div className="prose mt-8">
          <h2>Responsable del tratamiento</h2>
          <p>{policy.controller}</p>

          <h2>Finalidad</h2>
          <p>{policy.purpose}</p>

          <h2>Datos que se recogen</h2>
          <ul>
            {policy.dataCollected.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2>Base legal</h2>
          <p>{policy.legalBasis}</p>

          <h2>Conservación</h2>
          <p>{policy.retention}</p>

          <h2>Derechos del titular</h2>
          <p>{policy.rights}</p>
          <p>
            Canal para ejercerlos: <strong>{policy.contactChannel}</strong>
          </p>

          {policy.sections.map((section) => (
            <section key={section.id}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}
        </div>
      </article>
    </Container>
  )
}
