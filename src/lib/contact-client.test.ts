import { afterEach, describe, expect, it, vi } from 'vitest'
import { submitContact, type ContactPayload } from './contact-client'

const payload: ContactPayload = {
  name: 'Ana María',
  email: 'ana@example.com',
  reason: 'job',
  message: 'Me interesa tu perfil para una vacante de frontend junior en Medellín.',
  consent: true,
  policyVersion: '2026-12-13',
  website: '',
  formElapsedMs: 5000,
}

function respond(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('submitContact', () => {
  it('devuelve éxito con submissionId y duplicate', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        respond(200, {
          ok: true,
          data: { submissionId: 'uuid-1', receivedAt: '2026-12-13T00:00:00Z', duplicate: false },
        }),
      ),
    )

    await expect(submitContact(payload)).resolves.toEqual({
      ok: true,
      duplicate: false,
      submissionId: 'uuid-1',
    })
  })

  it('mapea errores de validación por campo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        respond(422, {
          ok: false,
          error: {
            code: 'validation_error',
            message: 'Revisa los campos',
            requestId: 'req-1',
            fields: [{ field: 'email', code: 'invalid_format', message: 'Formato inválido' }],
          },
        }),
      ),
    )

    await expect(submitContact(payload)).resolves.toEqual({
      ok: false,
      kind: 'validation',
      errors: [{ field: 'email', code: 'invalid_format', message: 'Formato inválido' }],
    })
  })

  it('lee retryAfterSeconds del cuerpo en 429', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        respond(429, {
          ok: false,
          error: {
            code: 'rate_limited',
            message: 'Espera',
            requestId: 'req-2',
            retryAfterSeconds: 45,
          },
        }),
      ),
    )

    await expect(submitContact(payload)).resolves.toEqual({
      ok: false,
      kind: 'rate_limited',
      retryAfterSeconds: 45,
    })
  })

  it('devuelve error de servidor cuando la red falla', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down')
      }),
    )

    await expect(submitContact(payload)).resolves.toEqual({
      ok: false,
      kind: 'server',
      code: 'service_unavailable',
    })
  })
})
