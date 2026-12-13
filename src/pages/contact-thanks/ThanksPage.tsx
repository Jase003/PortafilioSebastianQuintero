import { Seo } from '@/components/seo/Seo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { site } from '@/content/site'

export default function ThanksPage() {
  return (
    <>
      <Seo
        title={`Mensaje enviado — ${site.name}`}
        description="Confirmación de envío del formulario de contacto."
        path="/contacto/gracias/"
        noindex
      />
      <Container className="py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Contacto</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Mensaje enviado
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
          Gracias por escribir. Revisaré tu mensaje y responderé al correo que indicaste. Si
          necesitas añadir algo, puedes enviar un mensaje nuevo desde la página de contacto.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Volver al inicio</ButtonLink>
          <ButtonLink href="/proyectos/" variant="secondary">
            Ver proyectos
          </ButtonLink>
        </div>
      </Container>
    </>
  )
}
