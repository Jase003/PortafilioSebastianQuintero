import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { site } from '@/content/site'

export default function NotFoundPage() {
  return (
    <>
      <Seo
        title={`Página no encontrada — ${site.name}`}
        description="La página solicitada no existe. Vuelve al inicio o revisa los proyectos disponibles."
        path="/404.html"
        noindex
      />
      <Container className="py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Error 404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Esta página no existe
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
          Puede que el enlace esté mal escrito o que el contenido se haya movido. Desde aquí puedes
          volver al inicio, revisar los proyectos o escribirme.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Volver al inicio</ButtonLink>
          <ButtonLink href="/proyectos/" variant="secondary">
            Ver proyectos
          </ButtonLink>
          <ButtonLink href="/contacto/" variant="secondary">
            Contacto
          </ButtonLink>
        </div>
      </Container>
    </>
  )
}
