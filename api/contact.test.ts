/**
 * `POST|OPTIONS /api/contact` — contract tests (no network, no database).
 *
 * Covers the acceptance list of H5: 200 new/duplicate, 422 per limit,
 * `consent_required`, 429 with `Retry-After`, 403 origin, 413, 415, 405 with
 * `Allow`, 503 with the database down, silent discard and the no-JS branch.
 */
import { describe, expect, it } from 'vitest'
import type { ApiFailure, ContactSuccess } from '../shared/api-types'
import { API_ERROR_CODES, ApiFailureSchema, ContactSuccessSchema } from '../shared/contact-contract'
import type { ContactDeps } from './contact'
import { createContactHandler } from './contact'
import {
  createClock,
  createFakeEmailSender,
  createMemoryDb,
  createTestConfig,
  createTestLogger,
} from './_lib/testing'
import type { MemoryDb, TestLogger } from './_lib/testing'
import { createEmailSender } from './_lib/email'

const ORIGIN = 'https://portfolio.example'
const URL_UNDER_TEST = 'https://api.portfolio.example/api/contact'

const VALID = {
  name: 'María Fernanda Gómez',
  email: 'maria@example.com',
  reason: 'freelance' as const,
  serviceId: 'landing-page',
  message: 'Hola Sebastián, necesito una landing para mi negocio de café. ¿Tienes disponibilidad?',
  consent: true,
  policyVersion: '2026-12-01',
  website: '',
  formElapsedMs: 42_000,
}

function omit(base: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...base }
  delete copy[key]
  return copy
}

function buildHarness(overrides: Partial<ContactDeps> = {}) {
  const clock = createClock()
  const db = createMemoryDb({ now: clock.now })
  const email = createFakeEmailSender()
  const log = createTestLogger()
  let sequence = 0
  const handler = createContactHandler({
    config: createTestConfig(),
    db,
    email,
    log,
    now: () => new Date(clock.now()),
    newId: () => {
      sequence += 1
      return `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`
    },
    newRequestId: () => {
      sequence += 1
      return `11111111-1111-4111-8111-${String(sequence).padStart(12, '0')}`
    },
    ...overrides,
  })
  return { handler, db, email, log, clock }
}

type RequestOptions = {
  headers?: Record<string, string>
  method?: string
  origin?: string | null
  body?: string | null
}

function buildRequest(options: RequestOptions = {}): Request {
  const { headers = {}, method = 'POST', origin = ORIGIN, body = null } = options
  const composed = new Headers(headers)
  if (origin !== null) composed.set('origin', origin)
  return new Request(URL_UNDER_TEST, {
    method,
    headers: composed,
    body: method === 'GET' || method === 'HEAD' ? null : body,
  })
}

function postJson(body: unknown, options: Omit<RequestOptions, 'body' | 'method'> = {}) {
  return buildRequest({
    ...options,
    method: 'POST',
    headers: { 'content-type': 'application/json', ...options.headers },
    body: JSON.stringify(body),
  })
}

function postForm(fields: Record<string, string>, options: RequestOptions = {}) {
  return buildRequest({
    ...options,
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      ...options.headers,
    },
    body: new URLSearchParams(fields).toString(),
  })
}

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T
}

async function expectSuccess(response: Response): Promise<ContactSuccess> {
  expect(response.status).toBe(200)
  const body = await readJson<unknown>(response)
  const parsed = ContactSuccessSchema.safeParse(body)
  expect(parsed.success).toBe(true)
  return body as ContactSuccess
}

function expectNoPersonalDataInBody(raw: string): void {
  expect(raw).not.toContain(VALID.name)
  expect(raw).not.toContain(VALID.email)
  expect(raw).not.toContain(VALID.message)
}

function messageFor(db: MemoryDb) {
  const rows = [...db.messages.values()]
  expect(rows).toHaveLength(1)
  return rows[0]!
}

describe('POST /api/contact — success path', () => {
  it('persists the message, notifies and returns 200 with a submission id', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(VALID))
    const body = await expectSuccess(response)

    expect(body.data.duplicate).toBe(false)
    expect(body.data.receivedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(response.headers.get('x-request-id')).toBeTruthy()
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')

    const row = messageFor(harness.db)
    expect(row.id).toBe(body.data.submissionId)
    expect(row.consent_version).toBe(VALID.policyVersion)
    expect(row.service_id).toBe('landing-page')
    expect(row.status).toBe('new')
    expect(row.notified_at).not.toBeNull()
    expect(row.notification_attempts).toBe(1)

    expect(harness.email.sent).toHaveLength(1)
    expect(harness.email.sent[0]?.replyTo).toBe(VALID.email)
    expect(harness.email.sent[0]?.text).toContain(body.data.submissionId)
  })

  it('ignores serviceId when the reason is not freelance', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, reason: 'job' }))
    await expectSuccess(response)
    expect(messageFor(harness.db).service_id).toBeNull()
  })

  it('stores null serviceId when the client omits it', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(omit(VALID, 'serviceId')))
    await expectSuccess(response)
    expect(messageFor(harness.db).service_id).toBeNull()
  })

  it('accepts a submission without Idempotency-Key', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(VALID))
    await expectSuccess(response)
    expect(messageFor(harness.db).idempotency_key).toBeNull()
  })
})

describe('idempotency', () => {
  it('returns 200 duplicate for the same Idempotency-Key without persisting twice', async () => {
    const harness = buildHarness()
    const headers = { 'idempotency-key': 'abc12345-6789' }

    const first = await expectSuccess(await harness.handler(postJson(VALID, { headers })))
    const second = await expectSuccess(await harness.handler(postJson(VALID, { headers })))

    expect(first.data.duplicate).toBe(false)
    expect(second.data.duplicate).toBe(true)
    expect(second.data.submissionId).toBe(first.data.submissionId)
    expect(second.data.receivedAt).toBe(first.data.receivedAt)
    expect(harness.db.messages.size).toBe(1)
    expect(harness.email.sent).toHaveLength(1)
  })

  it('treats two concurrent submissions with the same key as one message', async () => {
    const harness = buildHarness()
    const headers = { 'idempotency-key': 'concurrent-key-1' }
    const [first, second] = await Promise.all([
      harness.handler(postJson(VALID, { headers })),
      harness.handler(postJson(VALID, { headers })),
    ])
    const statuses = [first.status, second.status].sort((a, b) => a - b)
    expect(statuses[0]).toBe(200)
    // The loser of the race may be throttled; a retry with the same key then
    // returns 200 duplicate because the row already exists.
    expect([200, 429]).toContain(statuses[1])
    expect(harness.db.messages.size).toBe(1)
    expect(harness.email.sent).toHaveLength(1)
  })

  it('rejects a malformed Idempotency-Key with 400 malformed_body', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postJson(VALID, { headers: { 'idempotency-key': 'short' } }),
    )
    expect(response.status).toBe(400)
    const body = await readJson<ApiFailure>(response)
    expect(body.error.code).toBe('malformed_body')
    expect(ApiFailureSchema.safeParse(body).success).toBe(true)
    expect(harness.db.messages.size).toBe(0)
  })

  it('ignores an empty Idempotency-Key', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postJson(VALID, { headers: { 'idempotency-key': '  ' } }),
    )
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(1)
  })
})

describe('validation (422)', () => {
  const cases: { label: string; body: Record<string, unknown>; field: string; code: string }[] = [
    { label: 'name missing', body: omit(VALID, 'name'), field: 'name', code: 'required' },
    { label: 'name too short', body: { ...VALID, name: 'a' }, field: 'name', code: 'too_short' },
    {
      label: 'name too long',
      body: { ...VALID, name: 'a'.repeat(81) },
      field: 'name',
      code: 'too_long',
    },
    {
      label: 'name with angle brackets',
      body: { ...VALID, name: 'a <b>' },
      field: 'name',
      code: 'invalid_characters',
    },
    { label: 'email missing', body: omit(VALID, 'email'), field: 'email', code: 'required' },
    {
      label: 'email invalid',
      body: { ...VALID, email: 'not-an-email' },
      field: 'email',
      code: 'invalid_format',
    },
    {
      label: 'email too long',
      body: { ...VALID, email: `${'a'.repeat(250)}@x.io` },
      field: 'email',
      code: 'too_long',
    },
    { label: 'reason missing', body: omit(VALID, 'reason'), field: 'reason', code: 'required' },
    {
      label: 'reason invalid',
      body: { ...VALID, reason: 'spam' },
      field: 'reason',
      code: 'invalid_value',
    },
    {
      label: 'serviceId invalid',
      body: { ...VALID, serviceId: 'Landing Page' },
      field: 'serviceId',
      code: 'invalid_format',
    },
    { label: 'message missing', body: omit(VALID, 'message'), field: 'message', code: 'required' },
    {
      label: 'message too short',
      body: { ...VALID, message: 'm'.repeat(19) },
      field: 'message',
      code: 'too_short',
    },
    {
      label: 'message too long',
      body: { ...VALID, message: 'm'.repeat(2001) },
      field: 'message',
      code: 'too_long',
    },
    {
      label: 'policyVersion missing',
      body: omit(VALID, 'policyVersion'),
      field: 'policyVersion',
      code: 'required',
    },
    {
      label: 'policyVersion invalid',
      body: { ...VALID, policyVersion: '01-12-2026' },
      field: 'policyVersion',
      code: 'invalid_format',
    },
    {
      label: 'unknown field',
      body: { ...VALID, nickname: 'spam' },
      field: 'body',
      code: 'invalid_value',
    },
  ]

  it.each(cases)('returns 422 for $label', async ({ body, field, code }) => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(body))
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.ok).toBe(false)
    expect(failure.error.code).toBe('validation_error')
    expect(failure.error.fields?.[0]).toMatchObject({ field, code })
    expect(API_ERROR_CODES).toContain(failure.error.code)
    expect(failure.error.requestId).toMatch(/^[0-9a-f-]{36}$/)
    expectNoPersonalDataInBody(JSON.stringify(failure))
    expect(harness.db.messages.size).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
  })

  it('caps the message length at exactly 2000 characters', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, message: 'm'.repeat(2000) }))
    await expectSuccess(response)
  })

  it('rejects values that are long in UTF-16 units but short in characters', async () => {
    const harness = buildHarness()
    // 10 emoji = 20 UTF-16 units (passes the shared schema) but 10 characters,
    // which would violate the CHECK of the database. Must be a clean 422.
    const response = await harness.handler(
      postJson({ ...VALID, message: '👍'.repeat(10), name: '👍' }),
    )
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('validation_error')
    expect(failure.error.fields?.map((issue) => issue.code)).toContain('too_short')
    expect(harness.db.messages.size).toBe(0)
  })

  it('rejects a JSON body that is not an object', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(['not', 'an', 'object']))
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.fields?.[0]).toMatchObject({ field: 'body', code: 'invalid_value' })
  })
})

describe('consent', () => {
  it('returns 422 consent_required when consent is false', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, consent: false }))
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('consent_required')
    expect(failure.error.fields?.[0]).toMatchObject({ field: 'consent', code: 'consent_required' })
    expect(harness.db.messages.size).toBe(0)
  })

  it('returns 422 consent_required when consent is missing', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(omit(VALID, 'consent')))
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('consent_required')
  })

  it('reports other invalid fields together with the consent issue', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, consent: false, email: 'nope' }))
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('validation_error')
    expect(failure.error.fields?.map((issue) => issue.field).sort()).toEqual(['consent', 'email'])
  })
})

describe('policy version authority (POLICY_VERSION)', () => {
  it('rejects a submission that does not match the configured version', async () => {
    const harness = buildHarness({
      config: createTestConfig({ policyVersion: '2026-12-13' }),
    })
    const response = await harness.handler(postJson({ ...VALID, policyVersion: '2026-12-01' }))
    expect(response.status).toBe(422)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('validation_error')
    expect(failure.error.fields?.[0]).toMatchObject({
      field: 'policyVersion',
      code: 'invalid_value',
    })
    expect(harness.db.messages.size).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
    expect(harness.log.entries.some((entry) => entry.outcome === 'policy_version')).toBe(true)
  })

  it('accepts a submission that matches the configured version', async () => {
    const harness = buildHarness({
      config: createTestConfig({ policyVersion: '2026-12-01' }),
    })
    await expectSuccess(await harness.handler(postJson(VALID)))
    expect(messageFor(harness.db).consent_version).toBe(VALID.policyVersion)
  })

  it('keeps format-only validation when POLICY_VERSION is not configured', async () => {
    const harness = buildHarness({ config: createTestConfig({ policyVersion: null }) })
    await expectSuccess(await harness.handler(postJson(VALID)))
    expect(harness.db.messages.size).toBe(1)
  })

  it('applies the comparison to the no-JS branch too', async () => {
    const harness = buildHarness({
      config: createTestConfig({ policyVersion: '2026-12-13' }),
    })
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: VALID.email,
        reason: VALID.reason,
        message: VALID.message,
        consent: 'on',
        policyVersion: '2026-12-01',
      }),
    )
    expect(response.status).toBe(422)
    expect(harness.db.messages.size).toBe(0)
  })
})

describe('request budget', () => {
  it('answers 503 inside the budget when the idempotency lookup is slow', async () => {
    const harness = buildHarness({ budgetMs: 60 })
    harness.db.setLatency(1000)

    const startedAt = Date.now()
    const response = await harness.handler(
      postJson(VALID, { headers: { 'idempotency-key': 'slow-lookup-key' } }),
    )
    const elapsed = Date.now() - startedAt

    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
    expect(elapsed).toBeLessThan(800)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('service_unavailable')
    expect(harness.db.messages.size).toBe(0)
  })

  it('does not start persistence after the budget is spent', async () => {
    const harness = buildHarness({ budgetMs: 60 })
    harness.db.setLatency(1000)

    const startedAt = Date.now()
    const response = await harness.handler(postJson(VALID))
    const elapsed = Date.now() - startedAt

    expect(response.status).toBe(503)
    expect(elapsed).toBeLessThan(800)
    expect(harness.db.messages.size).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
    const events = harness.log.entries.map((entry) => entry.event)
    expect(
      events.includes('request.deadline_exceeded') ||
        events.includes('contact.persist_failed') ||
        events.includes('throttle.error'),
    ).toBe(true)
  })

  it('reports a spent budget as 503 service_unavailable', async () => {
    const harness = buildHarness({ budgetMs: 0 })
    const response = await harness.handler(postJson(VALID))
    expect(response.status).toBe(503)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('service_unavailable')
    expect(harness.log.entries.some((entry) => entry.event === 'request.deadline_exceeded')).toBe(
      true,
    )
    expect(harness.db.messages.size).toBe(0)
  })
})

describe('degraded email configuration', () => {
  it('keeps the message and records the failure without faking success', async () => {
    const config = createTestConfig({ email: { driver: 'resend', apiKey: null } })
    const log = createTestLogger()
    let providerCalled = false
    const email = createEmailSender(config, log, {
      fetchImpl: async () => {
        providerCalled = true
        return new Response('{}', { status: 200 })
      },
    })
    const harness = buildHarness({ config, email, log })

    const response = await harness.handler(postJson(VALID))
    const body = await expectSuccess(response)

    const row = messageFor(harness.db)
    expect(row.id).toBe(body.data.submissionId)
    expect(row.notified_at).toBeNull()
    expect(row.notification_attempts).toBe(1)
    expect(row.notification_error_code).toBe('email_not_configured')
    expect(providerCalled).toBe(false)
    expect(log.entries.some((entry) => entry.event === 'notification.failed')).toBe(true)
  })
})

describe('rate limiting', () => {
  it('rejects the second submission from the same IP within 60 seconds', async () => {
    const harness = buildHarness()
    const first = await harness.handler(postJson(VALID))
    expect(first.status).toBe(200)

    const second = await harness.handler(postJson(VALID))
    expect(second.status).toBe(429)
    const retryAfter = Number(second.headers.get('retry-after'))
    expect(Number.isInteger(retryAfter)).toBe(true)
    expect(retryAfter).toBeGreaterThanOrEqual(1)
    expect(retryAfter).toBeLessThanOrEqual(60)

    const failure = await readJson<ApiFailure>(second)
    expect(failure.error.code).toBe('rate_limited')
    expect(failure.error.retryAfterSeconds).toBe(retryAfter)
    expect(harness.db.messages.size).toBe(1)
  })

  it('allows 3 submissions per hour per email and rejects the fourth', async () => {
    const harness = buildHarness()
    for (let index = 0; index < 3; index += 1) {
      const response = await harness.handler(postJson(VALID))
      expect(response.status).toBe(200)
      harness.clock.advance(61_000)
    }
    const fourth = await harness.handler(postJson(VALID))
    expect(fourth.status).toBe(429)
    const failure = await readJson<ApiFailure>(fourth)
    expect(failure.error.code).toBe('rate_limited')
    expect(harness.db.messages.size).toBe(3)
    expect(harness.email.sent).toHaveLength(3)
  })

  it('allows 5 submissions per 10 minutes per IP and rejects the sixth', async () => {
    const harness = buildHarness()
    for (let index = 0; index < 5; index += 1) {
      const response = await harness.handler(
        postJson({ ...VALID, email: `visitor${index}@example.com` }),
      )
      expect(response.status).toBe(200)
      harness.clock.advance(61_000)
    }
    const sixth = await harness.handler(postJson({ ...VALID, email: 'visitor5@example.com' }))
    expect(sixth.status).toBe(429)
    expect(harness.db.messages.size).toBe(5)
  })

  it('fails open when the throttle table is unavailable', async () => {
    const harness = buildHarness()
    harness.db.setFailure('throttle')
    const response = await harness.handler(postJson(VALID))
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(1)
    expect(harness.log.entries.some((entry) => entry.event === 'throttle.error')).toBe(true)
  })
})

describe('antispam silent discard', () => {
  it('answers 200 and persists nothing when the honeypot is filled', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, website: 'https://spam.example' }))
    const body = await expectSuccess(response)
    expect(body.data.duplicate).toBe(false)
    expect(harness.db.messages.has(body.data.submissionId)).toBe(false)
    expect(harness.db.messages.size).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
    expect(harness.log.entries.some((entry) => entry.event === 'contact.discarded')).toBe(true)
  })

  it('discards before validation, so bots cannot learn the rules', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postJson({ ...VALID, website: 'spam', email: 'not-an-email', message: 'short' }),
    )
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(0)
  })

  it('discards submissions that arrive before 2500 ms', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, formElapsedMs: 2499 }))
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(0)
  })

  it('accepts submissions at exactly 2500 ms', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, formElapsedMs: 2500 }))
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(1)
  })
})

describe('body handling', () => {
  it('rejects bodies over 16 KB with 413', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson({ ...VALID, message: 'm'.repeat(20_000) }))
    expect(response.status).toBe(413)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('payload_too_large')
    expect(harness.db.messages.size).toBe(0)
  })

  it('rejects unsupported content types with 415', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      buildRequest({
        method: 'POST',
        headers: { 'content-type': 'text/plain' },
        body: JSON.stringify(VALID),
      }),
    )
    expect(response.status).toBe(415)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('unsupported_media_type')
  })

  it('rejects invalid JSON with 400 malformed_body', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      buildRequest({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not-json',
      }),
    )
    expect(response.status).toBe(400)
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('malformed_body')
  })
})

describe('method and origin policy', () => {
  it('answers 405 with Allow for unsupported methods', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      buildRequest({ method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{}' }),
    )
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('OPTIONS, POST')
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('method_not_allowed')
  })

  it('answers 204 with CORS headers on preflight', async () => {
    const harness = buildHarness()
    const response = await harness.handler(buildRequest({ method: 'OPTIONS' }))
    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN)
    expect(response.headers.get('access-control-allow-methods')).toBe('POST, OPTIONS')
    expect(response.headers.get('access-control-allow-headers')).toContain('Idempotency-Key')
    expect(response.headers.get('access-control-max-age')).toBe('600')
    expect(response.headers.get('access-control-allow-credentials')).toBeNull()
    expect(response.headers.get('vary')).toBe('Origin')
  })

  it('rejects a foreign origin with 403 and no CORS headers', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(VALID, { origin: 'https://evil.example' }))
    expect(response.status).toBe(403)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('forbidden_origin')
    expect(harness.db.messages.size).toBe(0)
  })

  it('rejects a foreign origin on preflight too', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      buildRequest({ method: 'OPTIONS', origin: 'https://evil.example' }),
    )
    expect(response.status).toBe(403)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('allows requests without Origin (curl, monitors)', async () => {
    const harness = buildHarness()
    const response = await harness.handler(postJson(VALID, { origin: null }))
    await expectSuccess(response)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    expect(response.headers.get('vary')).toBe('Origin')
  })
})

describe('dependencies', () => {
  it('returns 503 with Retry-After when the database is down', async () => {
    const harness = buildHarness()
    harness.db.setFailure('all')
    const response = await harness.handler(postJson(VALID))
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
    const failure = await readJson<ApiFailure>(response)
    expect(failure.error.code).toBe('service_unavailable')
    expect(harness.db.messages.size).toBe(0)
  })

  it('keeps the message when the email provider fails', async () => {
    const harness = buildHarness()
    harness.email.setResult({ ok: false, errorCode: 'email_provider_error' })

    const response = await harness.handler(postJson(VALID))
    const body = await expectSuccess(response)

    const row = messageFor(harness.db)
    expect(row.id).toBe(body.data.submissionId)
    expect(row.notified_at).toBeNull()
    expect(row.notification_attempts).toBe(1)
    expect(row.notification_error_code).toBe('email_provider_error')
    expect(harness.log.entries.some((entry) => entry.event === 'notification.failed')).toBe(true)
  })

  it('answers 200 when the notification step throws unexpectedly', async () => {
    const harness = buildHarness()
    harness.email.send = async () => {
      throw new Error('unexpected transport bug')
    }

    const response = await harness.handler(postJson(VALID))
    await expectSuccess(response)
    expect(harness.db.messages.size).toBe(1)
    expect(harness.log.entries.some((entry) => entry.event === 'notification.failed')).toBe(true)
  })
})

describe('urlencoded branch (no-JS)', () => {
  it('redirects with 303 to the thanks page and persists the message', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: VALID.email,
        reason: VALID.reason,
        serviceId: VALID.serviceId,
        message: VALID.message,
        consent: 'on',
        policyVersion: VALID.policyVersion,
        formElapsedMs: '42000',
      }),
    )
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe(`${ORIGIN}/contacto/gracias/`)
    expect(harness.db.messages.size).toBe(1)
    expect(messageFor(harness.db).consent_version).toBe(VALID.policyVersion)
  })

  it('coerces consent="true" and consent="1" to true', async () => {
    const harness = buildHarness()
    for (const value of ['true', '1']) {
      const response = await harness.handler(
        postForm({
          name: VALID.name,
          email: `${value}-${harness.db.messages.size}@example.com`,
          reason: 'other',
          message: VALID.message,
          consent: value,
          policyVersion: VALID.policyVersion,
        }),
      )
      expect(response.status).toBe(303)
      harness.clock.advance(61_000)
    }
    expect(harness.db.messages.size).toBe(2)
  })

  it('treats an empty or unsupported consent as missing consent', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: VALID.email,
        reason: 'other',
        message: VALID.message,
        consent: 'nope',
        policyVersion: VALID.policyVersion,
      }),
    )
    expect(response.status).toBe(422)
    const html = await response.text()
    expect(html).toContain('consentimiento')
    expect(html).not.toContain(VALID.email)
    expect(harness.db.messages.size).toBe(0)
  })

  it('treats empty values as absent (required errors)', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: '',
        reason: 'other',
        message: VALID.message,
        consent: 'on',
        policyVersion: VALID.policyVersion,
      }),
    )
    expect(response.status).toBe(422)
    expect(harness.db.messages.size).toBe(0)
  })

  it('drops a non-numeric formElapsedMs instead of failing', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: VALID.email,
        reason: 'other',
        message: VALID.message,
        consent: 'on',
        policyVersion: VALID.policyVersion,
        formElapsedMs: 'abc',
      }),
    )
    expect(response.status).toBe(303)
    expect(harness.db.messages.size).toBe(1)
  })

  it('discards form submissions that arrive before the minimum time', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: VALID.name,
        email: VALID.email,
        reason: 'other',
        message: VALID.message,
        consent: 'on',
        policyVersion: VALID.policyVersion,
        formElapsedMs: '1000',
      }),
    )
    expect(response.status).toBe(303)
    expect(harness.db.messages.size).toBe(0)
  })

  it('renders a minimal HTML error document for invalid form posts', async () => {
    const harness = buildHarness()
    const response = await harness.handler(
      postForm({
        name: 'a',
        email: VALID.email,
        reason: 'other',
        message: 'short',
        consent: 'on',
        policyVersion: VALID.policyVersion,
      }),
    )
    expect(response.status).toBe(422)
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8')
    expect(response.headers.get('cache-control')).toBe('no-store')
    const html = await response.text()
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('Revisa los campos marcados.')
    expect(html).not.toContain(VALID.email)
  })
})

describe('logging hygiene', () => {
  it('never receives personal data in log fields', async () => {
    const harness = buildHarness()
    await harness.handler(postJson(VALID))
    harness.clock.advance(61_000)
    await harness.handler(postJson({ ...VALID, email: 'invalid' }))
    harness.clock.advance(61_000)
    await harness.handler(postJson({ ...VALID, website: 'spam' }))

    const allowed = new Set([
      'ts',
      'level',
      'event',
      'requestId',
      'route',
      'method',
      'status',
      'durationMs',
      'errorCode',
      'outcome',
      'field',
      'bucket',
      'retryAfterSeconds',
      'duplicate',
      'purgedMessages',
      'purgedThrottle',
      'notificationsRetried',
      'notificationsFailed',
      'attempts',
      'driver',
      'version',
    ])

    expect(harness.log.entries.length).toBeGreaterThan(0)
    for (const entry of harness.log.entries) {
      for (const key of Object.keys(entry)) {
        expect(allowed.has(key)).toBe(true)
      }
    }
    const serialized = JSON.stringify(harness.log.entries as TestLogger['entries'])
    expect(serialized).not.toContain(VALID.email)
    expect(serialized).not.toContain(VALID.name)
    expect(serialized).not.toContain('landing-page app')
  })
})
