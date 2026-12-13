import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Seo } from '@/components/seo/Seo'
import { Container } from '@/components/ui/Container'
import { privacyPolicy } from '@/content/privacy'
import { getRouteMeta } from '@/content/route-meta'
import { services } from '@/content/services'
import { formatDateTime } from '@/lib/format'
import { createIdempotencyKey, submitContact } from '@/lib/contact-client'
import {
  limits,
  messageForCode,
  messageForField,
  validateContact,
  type ContactDraft,
  type ContactReason,
  type FieldError,
  type FormField,
} from '@/lib/contact-validation'

const meta = getRouteMeta('/contacto/')

const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

const reasonOptions: { value: ContactReason; label: string }[] = [
  { value: 'job', label: 'Empleo o prácticas' },
  { value: 'freelance', label: 'Proyecto freelance' },
  { value: 'other', label: 'Otro motivo' },
]

const fieldOrder: FormField[] = ['name', 'email', 'reason', 'message', 'consent']

/** Microcopy propio por campo para el error `required` (el genérico no ayuda). */
function requiredMessage(field: FormField): string {
  switch (field) {
    case 'name':
      return 'Escribe tu nombre.'
    case 'email':
      return 'Escribe tu correo electrónico.'
    case 'reason':
      return 'Selecciona un motivo.'
    case 'serviceId':
      return 'Selecciona un servicio.'
    case 'message':
      return 'Escribe un mensaje.'
    case 'consent':
      return 'Marca la casilla para continuar.'
  }
}

function fieldMessage(field: FormField, code: string): string {
  return code === 'required' ? requiredMessage(field) : messageForField(field, code)
}

export default function ContactPage() {
  const [searchParams] = useSearchParams()
  const initialReason: ContactReason | '' = (() => {
    const motivo = searchParams.get('motivo')
    return motivo === 'job' || motivo === 'freelance' || motivo === 'other' ? motivo : ''
  })()
  const initialService = (() => {
    const servicio = searchParams.get('servicio')
    return servicio && services.some((service) => service.id === servicio) ? servicio : ''
  })()

  const [draft, setDraft] = useState<ContactDraft>({
    name: '',
    email: '',
    reason: initialReason,
    serviceId: initialService,
    message: '',
    consent: false,
    website: '',
  })
  const [errors, setErrors] = useState<FieldError[]>([])
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [serverCode, setServerCode] = useState<string>('')
  const [retrySeconds, setRetrySeconds] = useState(0)
  const [duplicateNotice, setDuplicateNotice] = useState(false)
  const [submittedAt, setSubmittedAt] = useState('')

  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const reasonRef = useRef<HTMLSelectElement>(null)
  const serviceRef = useRef<HTMLSelectElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)
  const successHeading = useRef<HTMLHeadingElement>(null)
  const rateLimitAnnouncement = useRef<HTMLParagraphElement>(null)
  const previousRetry = useRef(0)
  const mountedAt = useRef<number>(0)
  const idempotencyKey = useRef<string | null>(null)

  const refs = {
    name: nameRef,
    email: emailRef,
    reason: reasonRef,
    serviceId: serviceRef,
    message: messageRef,
    consent: consentRef,
  }

  useEffect(() => {
    mountedAt.current = Date.now()
  }, [])

  useEffect(() => {
    if (retrySeconds <= 0) return
    const timer = window.setInterval(() => {
      setRetrySeconds((value) => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [retrySeconds])

  useEffect(() => {
    if (status === 'success') successHeading.current?.focus()
  }, [status])

  // Anuncia solo el fin del bloqueo, nunca el inicio (la alerta ya lo anuncia).
  useEffect(() => {
    const region = rateLimitAnnouncement.current
    if (!region) return
    if (retrySeconds === 0 && previousRetry.current > 0 && serverCode === 'rate_limited') {
      region.textContent = 'Ya puedes volver a enviar el mensaje.'
    }
    previousRetry.current = retrySeconds
  }, [retrySeconds, serverCode])

  function errorFor(field: FormField): FieldError | undefined {
    return errors.find((error) => error.field === field)
  }

  function describedBy(field: FormField, helpId?: string): string | undefined {
    const ids = [helpId, errorFor(field) ? `${field}-error` : undefined].filter(Boolean)
    return ids.length > 0 ? ids.join(' ') : undefined
  }

  function focusFirstError(nextErrors: FieldError[]) {
    const first = fieldOrder.find((field) => nextErrors.some((error) => error.field === field))
    if (first) {
      const element = refs[first].current
      element?.focus()
      element?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }

  function retry() {
    setStatus('idle')
    setServerCode('')
    setErrors([])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting' || retrySeconds > 0) return

    const clientErrors = validateContact(draft)
    if (clientErrors.length > 0) {
      setErrors(clientErrors)
      setStatus('idle')
      focusFirstError(clientErrors)
      return
    }

    setErrors([])
    setStatus('submitting')
    setServerCode('')

    idempotencyKey.current ??= createIdempotencyKey()

    const result = await submitContact(
      {
        name: draft.name.trim(),
        email: draft.email.trim(),
        reason: draft.reason === '' ? 'other' : draft.reason,
        ...(draft.reason === 'freelance' && draft.serviceId ? { serviceId: draft.serviceId } : {}),
        message: draft.message.trim(),
        consent: true,
        policyVersion: privacyPolicy.version,
        website: draft.website,
        formElapsedMs: mountedAt.current > 0 ? Date.now() - mountedAt.current : 3000,
      },
      { idempotencyKey: idempotencyKey.current },
    )

    if (result.ok) {
      idempotencyKey.current = null
      setDuplicateNotice(result.duplicate)
      setSubmittedAt(result.receivedAt)
      setStatus('success')
      return
    }

    if (result.kind === 'validation') {
      const policyIssue = result.errors.some((error) => error.field === 'policyVersion')
      setErrors(result.errors)
      setStatus('error')
      setServerCode(policyIssue ? 'policy_version_mismatch' : 'validation_error')
      if (!policyIssue) focusFirstError(result.errors)
      return
    }

    if (result.kind === 'rate_limited') {
      setRetrySeconds(result.retryAfterSeconds)
      setServerCode('rate_limited')
      setStatus('error')
      return
    }

    setServerCode(result.code)
    setStatus('error')
  }

  function update<K extends keyof ContactDraft>(key: K, value: ContactDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const summaryErrors = errors.filter((error) => error.field !== 'body' && error.field !== 'policyVersion')
  const isSubmitting = status === 'submitting'
  const blocked = isSubmitting || retrySeconds > 0
  const hasServerError = status === 'error' && serverCode !== '' && summaryErrors.length === 0
  const isRateLimited = retrySeconds > 0
  const firstName = draft.name.trim().split(/\s+/)[0] ?? ''

  return (
    <>
      <Seo title={meta.title} description={meta.description} path={meta.path} />
      <Container className="py-14">
        <header className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">Contacto</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Cuéntame qué necesitas
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-muted">
            Para oportunidades de empleo, prácticas o proyectos freelance. Incluye contexto y plazo;
            respondo por correo.
          </p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          {status === 'success' ? (
            <div
              role="status"
              aria-live="polite"
              className="max-w-2xl rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-6 lg:col-span-8"
            >
              <h2 ref={successHeading} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-ink">
                Mensaje enviado
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                {duplicateNotice
                  ? 'Tu mensaje ya se había recibido; no lo enviamos de nuevo. Responderé al correo que indicaste.'
                  : `Gracias${firstName ? `, ${firstName}` : ''}. Revisaré tu mensaje y responderé al correo que indicaste.`}
              </p>
              {submittedAt ? (
                <p className="mt-2 font-mono text-xs text-ink-muted">
                  Recibido el {formatDateTime(submittedAt)}
                </p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
                <Link to="/">Volver al inicio</Link>
                <Link to="/proyectos/">Ver proyectos</Link>
              </div>
            </div>
          ) : (
            <form
              action={`${apiBase}/api/contact`}
              method="post"
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
              className="max-w-2xl lg:col-span-8"
            >
              <p role="status" aria-live="polite" className="sr-only">
                {isSubmitting ? 'Enviando el mensaje…' : ''}
              </p>
              {/* Región separada: la cuenta atrás no se anuncia cada segundo. */}
              <p
                ref={rateLimitAnnouncement}
                role="status"
                aria-live="polite"
                className="sr-only"
              />

              {hasServerError ? (
                <div role="alert" className="mb-6 rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-4">
                  <p className="text-sm font-semibold text-ink">
                    {isRateLimited
                      ? 'Demasiados envíos seguidos.'
                      : serverCode === 'rate_limited'
                        ? 'Ya puedes volver a enviar.'
                        : messageForCode(serverCode)}
                  </p>
                  {isRateLimited ? (
                    <p aria-hidden="true" className="mt-1 text-sm text-ink-muted">
                      Podrás reintentar en {retrySeconds} s.
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    {isRateLimited ? (
                      <button
                        type="button"
                        aria-disabled
                        className="control inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                      >
                        Reintentar en {retrySeconds} s
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={retry}
                        className="control inline-flex min-h-11 items-center rounded-control border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface"
                      >
                        Reintentar
                      </button>
                    )}
                    <Link to="/privacidad/" className="text-sm font-semibold">
                      Ver canal de contacto alternativo
                    </Link>
                  </div>
                </div>
              ) : null}

              {summaryErrors.length > 0 ? (
                <div role="alert" className="mb-6 rounded-card border border-line border-l-2 border-l-accent-text bg-surface p-4">
                  <p className="text-sm font-semibold text-ink">
                    Revisa {summaryErrors.length === 1 ? 'un campo' : `${summaryErrors.length} campos`}{' '}
                    antes de enviar:
                  </p>
                  <ul className="mt-2 list-inside list-disc text-sm text-ink-muted">
                    {summaryErrors.map((error) => (
                      <li key={`${error.field}-${error.code}`}>
                        <a href={`#${error.field}`} className="text-ink-muted">
                          {labelFor(error.field)}:{' '}
                          {error.field === 'body' || error.field === 'policyVersion'
                            ? messageForCode(error.code)
                            : fieldMessage(error.field as FormField, error.code)}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-ink">
                    Nombre <span className="font-normal text-ink-muted">(obligatorio)</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    ref={nameRef}
                    value={draft.name}
                    onChange={(event) => update('name', event.target.value)}
                    autoComplete="name"
                    readOnly={isSubmitting}
                    required
                    aria-required="true"
                    maxLength={limits.nameMax}
                    aria-invalid={errorFor('name') ? true : undefined}
                    aria-describedby={describedBy('name', 'name-help')}
                    className="mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                  />
                  <p id="name-help" className="mt-1 text-xs text-ink-muted">
                    Entre {limits.nameMin} y {limits.nameMax} caracteres.
                  </p>
                  {errorFor('name') ? (
                    <p id="name-error" className="mt-1 text-sm font-medium text-accent-text">
                      <span aria-hidden="true">⚠ </span>
                      {fieldMessage('name', errorFor('name')!.code)}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-ink">
                    Correo electrónico{' '}
                    <span className="font-normal text-ink-muted">(obligatorio)</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    ref={emailRef}
                    value={draft.email}
                    onChange={(event) => update('email', event.target.value)}
                    autoComplete="email"
                    readOnly={isSubmitting}
                    required
                    aria-required="true"
                    maxLength={limits.emailMax}
                    aria-invalid={errorFor('email') ? true : undefined}
                    aria-describedby={describedBy('email')}
                    className="mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                  />
                  {errorFor('email') ? (
                    <p id="email-error" className="mt-1 text-sm font-medium text-accent-text">
                      <span aria-hidden="true">⚠ </span>
                      {fieldMessage('email', errorFor('email')!.code)}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="reason" className="block text-sm font-semibold text-ink">
                    Motivo <span className="font-normal text-ink-muted">(obligatorio)</span>
                  </label>
                  <select
                    id="reason"
                    name="reason"
                    ref={reasonRef}
                    value={draft.reason}
                    onChange={(event) => update('reason', event.target.value as ContactReason | '')}
                    required
                    aria-required="true"
                    aria-invalid={errorFor('reason') ? true : undefined}
                    aria-describedby={describedBy('reason')}
                    className="mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                  >
                    <option value="">Selecciona una opción</option>
                    {reasonOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errorFor('reason') ? (
                    <p id="reason-error" className="mt-1 text-sm font-medium text-accent-text">
                      <span aria-hidden="true">⚠ </span>
                      {fieldMessage('reason', errorFor('reason')!.code)}
                    </p>
                  ) : null}
                </div>

                {draft.reason === 'freelance' ? (
                  <div>
                    <label htmlFor="serviceId" className="block text-sm font-semibold text-ink">
                      Servicio de interés{' '}
                      <span className="font-normal text-ink-muted">(opcional)</span>
                    </label>
                    <select
                      id="serviceId"
                      name="serviceId"
                      ref={serviceRef}
                      value={draft.serviceId}
                      onChange={(event) => update('serviceId', event.target.value)}
                      aria-describedby={describedBy('serviceId')}
                      className="mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                    >
                      <option value="">Aún no lo sé</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </select>
                    {errorFor('serviceId') ? (
                      <p id="serviceId-error" className="mt-1 text-sm font-medium text-accent-text">
                        <span aria-hidden="true">⚠ </span>
                        {fieldMessage('serviceId', errorFor('serviceId')!.code)}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <label htmlFor="message" className="block text-sm font-semibold text-ink">
                    Mensaje <span className="font-normal text-ink-muted">(obligatorio)</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    ref={messageRef}
                    value={draft.message}
                    onChange={(event) => update('message', event.target.value)}
                    required
                    aria-required="true"
                    rows={7}
                    readOnly={isSubmitting}
                    minLength={limits.messageMin}
                    maxLength={limits.messageMax}
                    aria-invalid={errorFor('message') ? true : undefined}
                    aria-describedby={describedBy('message', 'message-help')}
                    className="mt-2 w-full control min-h-11 w-full rounded-control border border-line-strong bg-surface px-4 py-3 text-base text-ink"
                  />
                  <p id="message-help" className="mt-1 text-xs text-ink-muted">
                    Entre {limits.messageMin} y {limits.messageMax} caracteres. Indica contexto,
                    plazo y qué esperas del trabajo.
                  </p>
                  {errorFor('message') ? (
                    <p id="message-error" className="mt-1 text-sm font-medium text-accent-text">
                      <span aria-hidden="true">⚠ </span>
                      {fieldMessage('message', errorFor('message')!.code)}
                    </p>
                  ) : null}
                </div>

                <div
                  aria-hidden="true"
                  className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
                >
                  <label htmlFor="website">No completes este campo</label>
                  <input
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={draft.website}
                    onChange={(event) => update('website', event.target.value)}
                  />
                </div>

                <input type="hidden" name="policyVersion" value={privacyPolicy.version} />

                <div>
                  <div className="flex items-start gap-3">
                    <input
                      id="consent"
                      name="consent"
                      type="checkbox"
                      ref={consentRef}
                      checked={draft.consent}
                      onChange={(event) => update('consent', event.target.checked)}
                      required
                      aria-required="true"
                      aria-invalid={errorFor('consent') ? true : undefined}
                      aria-describedby={describedBy('consent')}
                      className="mt-1 h-6 w-6 shrink-0 rounded-sm accent-[var(--accent-primary)]"
                    />
                    <label htmlFor="consent" className="text-sm leading-relaxed text-ink-muted">
                      Acepto la{' '}
                      <Link to="/privacidad/" target="_blank" rel="noopener noreferrer">
                        política de privacidad
                      </Link>{' '}
                      y el tratamiento de mis datos para responder a este mensaje.{' '}
                      <span className="text-xs">(Se abre en una pestaña nueva)</span>
                    </label>
                  </div>
                  {errorFor('consent') ? (
                    <p id="consent-error" className="mt-1 text-sm font-medium text-accent-text">
                      <span aria-hidden="true">⚠ </span>
                      {fieldMessage('consent', errorFor('consent')!.code)}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    aria-disabled={blocked}
                    className="lift inline-flex min-h-14 min-w-44 items-center justify-center rounded-control bg-accent px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-hover aria-disabled:cursor-not-allowed sm:min-h-11"
                  >
                    {isSubmitting ? 'Enviando…' : 'Enviar mensaje'}
                  </button>
                  <p className="text-xs text-ink-muted">
                    Sin JavaScript, el formulario también se envía y confirma.
                  </p>
                </div>
              </div>
            </form>
          )}

          <aside className="space-y-6 rounded-card border border-line bg-surface p-6 text-sm lg:col-span-4 lg:max-w-xs">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Qué incluir
              </h2>
              <ul className="mt-2 space-y-2 text-ink-muted">
                <li>Contexto del proyecto o vacante.</li>
                <li>Plazo y alcance esperado.</li>
                <li>Enlaces relevantes, si existen.</li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Tiempo de respuesta
              </h2>
              <p className="mt-2 text-ink-muted">[PENDIENTE: plazo de respuesta]</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Tus datos
              </h2>
              <p className="mt-2 text-ink-muted">
                Se usan solo para responderte y se conservan 12 meses. Puedes pedir su borrado en
                cualquier momento.
              </p>
            </div>
          </aside>
        </div>
      </Container>
    </>
  )
}

function labelFor(field: string): string {
  switch (field) {
    case 'name':
      return 'Nombre'
    case 'email':
      return 'Correo'
    case 'reason':
      return 'Motivo'
    case 'serviceId':
      return 'Servicio'
    case 'message':
      return 'Mensaje'
    case 'consent':
      return 'Consentimiento'
    default:
      return 'Formulario'
  }
}
