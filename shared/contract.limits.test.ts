/**
 * Contract snapshot + boundary validation.
 *
 * ADR-007 requires this test: changing a limit or a code must break the suite so
 * the document (`docs/architecture/03-contratos-api.md`) is updated in the same
 * change.
 */
import { describe, expect, it } from 'vitest'
import {
  API_ERROR_CODES,
  ApiFailureSchema,
  ContactRequestSchema,
  ContactSuccessSchema,
  CONTACT_LIMITS,
  CONTACT_REASONS,
  FIELD_ERROR_CODES,
  HealthSuccessSchema,
  MaintenanceSuccessSchema,
} from './contact-contract'

const VALID = {
  name: 'María Fernanda Gómez',
  email: 'maria@example.com',
  reason: 'freelance' as const,
  serviceId: 'landing-page',
  message: 'Hola Sebastián, necesito una landing para mi negocio de café. ¿Tienes disponibilidad?',
  consent: true,
  policyVersion: '2026-12-01',
  formElapsedMs: 42_000,
}

function errorPaths(input: unknown): string[] {
  const result = ContactRequestSchema.safeParse(input)
  if (result.success) return []
  return result.error.issues.map((issue) => issue.path.join('.'))
}

describe('contract limits (snapshot)', () => {
  it('keeps the documented numeric limits', () => {
    expect(CONTACT_LIMITS).toEqual({
      name: { min: 2, max: 80 },
      email: { max: 254 },
      serviceId: { max: 64 },
      message: { min: 20, max: 2000 },
      bodyBytes: 16 * 1024,
      idempotencyKey: { min: 8, max: 64 },
      minFormElapsedMs: 2500,
    })
  })

  it('keeps the documented enums and error catalogs', () => {
    expect(CONTACT_REASONS).toEqual(['job', 'freelance', 'other'])
    expect(API_ERROR_CODES).toEqual([
      'malformed_body',
      'forbidden_origin',
      'method_not_allowed',
      'not_found',
      'payload_too_large',
      'unsupported_media_type',
      'validation_error',
      'consent_required',
      'rate_limited',
      'internal_error',
      'service_unavailable',
      'unauthorized',
    ])
    expect(FIELD_ERROR_CODES).toEqual([
      'required',
      'too_short',
      'too_long',
      'invalid_format',
      'invalid_value',
      'invalid_characters',
      'consent_required',
    ])
  })
})

describe('ContactRequestSchema boundaries', () => {
  it('accepts a valid request', () => {
    expect(ContactRequestSchema.safeParse(VALID).success).toBe(true)
  })

  it('accepts name of exactly 2 and 80 characters', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'ab' }).success).toBe(true)
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'a'.repeat(80) }).success).toBe(true)
  })

  it('rejects name of 1 and 81 characters', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'a' }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'a'.repeat(81) }).success).toBe(false)
  })

  it('rejects angle brackets in the name', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'a<b' }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, name: 'a>b' }).success).toBe(false)
  })

  it('accepts message of exactly 20 and 2000 characters', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, message: 'm'.repeat(20) }).success).toBe(true)
    expect(ContactRequestSchema.safeParse({ ...VALID, message: 'm'.repeat(2000) }).success).toBe(
      true,
    )
  })

  it('rejects message of 19 and 2001 characters', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, message: 'm'.repeat(19) }).success).toBe(
      false,
    )
    expect(ContactRequestSchema.safeParse({ ...VALID, message: 'm'.repeat(2001) }).success).toBe(
      false,
    )
  })

  it('rejects emails without a valid pragmatic format', () => {
    for (const email of ['plainaddress', 'a@b', 'a b@example.com', 'a@example', '@example.com']) {
      expect(ContactRequestSchema.safeParse({ ...VALID, email }).success).toBe(false)
    }
    expect(ContactRequestSchema.safeParse({ ...VALID, email: 'a@b.co' }).success).toBe(true)
  })

  it('rejects emails longer than 254 characters', () => {
    const email = `${'a'.repeat(250)}@x.io`
    expect(email.length).toBeGreaterThan(254)
    expect(ContactRequestSchema.safeParse({ ...VALID, email }).success).toBe(false)
  })

  it('requires consent to be exactly true', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, consent: false }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, consent: 'true' }).success).toBe(false)
    const withoutConsent = { ...VALID } as Record<string, unknown>
    delete withoutConsent.consent
    expect(ContactRequestSchema.safeParse(withoutConsent).success).toBe(false)
  })

  it('validates the policy version format', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, policyVersion: '2026-1-1' }).success).toBe(
      false,
    )
    expect(ContactRequestSchema.safeParse({ ...VALID, policyVersion: '2026-12-01' }).success).toBe(
      true,
    )
  })

  it('validates the service id pattern and accepts null', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, serviceId: 'Landing' }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, serviceId: null }).success).toBe(true)
    expect(ContactRequestSchema.safeParse({ ...VALID, serviceId: 'a'.repeat(65) }).success).toBe(
      false,
    )
  })

  it('rejects unknown fields (strict schema)', () => {
    expect(errorPaths({ ...VALID, nickname: 'spam' })).toContain('')
  })

  it('accepts an empty honeypot and rejects an oversized one', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, website: '' }).success).toBe(true)
    expect(ContactRequestSchema.safeParse({ ...VALID, website: 'x'.repeat(101) }).success).toBe(
      false,
    )
  })

  it('bounds formElapsedMs to integers within 0 and 86400000', () => {
    expect(ContactRequestSchema.safeParse({ ...VALID, formElapsedMs: 0 }).success).toBe(true)
    expect(ContactRequestSchema.safeParse({ ...VALID, formElapsedMs: 86_400_000 }).success).toBe(
      true,
    )
    expect(ContactRequestSchema.safeParse({ ...VALID, formElapsedMs: -1 }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, formElapsedMs: 1.5 }).success).toBe(false)
    expect(ContactRequestSchema.safeParse({ ...VALID, formElapsedMs: 86_400_001 }).success).toBe(
      false,
    )
  })

  it('accepts every documented reason and rejects others', () => {
    for (const reason of CONTACT_REASONS) {
      expect(ContactRequestSchema.safeParse({ ...VALID, reason }).success).toBe(true)
    }
    expect(ContactRequestSchema.safeParse({ ...VALID, reason: 'spam' }).success).toBe(false)
  })
})

describe('response schemas match the documented examples', () => {
  it('accepts the ContactSuccess examples', () => {
    expect(
      ContactSuccessSchema.safeParse({
        ok: true,
        data: {
          submissionId: '0b7a2a5e-1f2b-4a4c-9a2e-6f8c1b2d3e4f',
          receivedAt: '2026-12-13T18:04:11.512Z',
          duplicate: false,
        },
      }).success,
    ).toBe(true)
    expect(
      ContactSuccessSchema.safeParse({
        ok: true,
        data: {
          submissionId: '0b7a2a5e-1f2b-4a4c-9a2e-6f8c1b2d3e4f',
          receivedAt: '2026-12-13T18:04:11.512Z',
          duplicate: true,
        },
      }).success,
    ).toBe(true)
  })

  it('accepts the ApiError examples and rejects unknown codes', () => {
    const failure = {
      ok: false,
      error: {
        code: 'validation_error',
        message: 'Revisa los campos marcados.',
        requestId: '5f0f6a52-2c5f-4f3e-9a37-3f1a1a1a1a1a',
        fields: [
          {
            field: 'message',
            code: 'too_short',
            message: 'El mensaje debe tener al menos 20 caracteres.',
          },
        ],
      },
    }
    expect(ApiFailureSchema.safeParse(failure).success).toBe(true)
    expect(
      ApiFailureSchema.safeParse({
        ...failure,
        error: { ...failure.error, code: 'unexpected_code' },
      }).success,
    ).toBe(false)
    expect(
      ApiFailureSchema.safeParse({
        ...failure,
        error: {
          ...failure.error,
          fields: [{ field: 'nickname', code: 'required', message: 'x' }],
        },
      }).success,
    ).toBe(false)
  })

  it('accepts the HealthSuccess examples', () => {
    expect(
      HealthSuccessSchema.safeParse({
        ok: true,
        data: {
          status: 'ok',
          db: 'up',
          email: 'configured',
          version: '0.1.0',
          checkedAt: '2026-12-13T18:04:11.512Z',
        },
      }).success,
    ).toBe(true)
  })

  it('accepts the MaintenanceSuccess example', () => {
    expect(
      MaintenanceSuccessSchema.safeParse({
        ok: true,
        data: {
          purgedMessages: 0,
          purgedThrottle: 3,
          notificationsRetried: 1,
          notificationsFailed: 0,
        },
      }).success,
    ).toBe(true)
  })
})
