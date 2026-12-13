/**
 * `GET /api/cron/maintenance` — purge and notification retry tests.
 */
import { describe, expect, it } from 'vitest'
import { MaintenanceSuccessSchema } from '../../shared/contact-contract'
import { createMaintenanceHandler } from './maintenance'
import type { MaintenanceDeps } from './maintenance'
import {
  createClock,
  createFakeEmailSender,
  createMemoryDb,
  createTestConfig,
  createTestLogger,
} from '../_lib/testing'
import type { MemoryMessage } from '../_lib/testing'

const URL_UNDER_TEST = 'https://api.portfolio.example/api/cron/maintenance'
const SECRET = 'test-cron-secret'
const DAY_MS = 24 * 60 * 60 * 1000

function seedMessage(overrides: Partial<MemoryMessage> = {}): MemoryMessage {
  return {
    id: overrides.id ?? '00000000-0000-4000-8000-000000000001',
    created_at: overrides.created_at ?? '2026-12-01T10:00:00.000Z',
    name: 'María Fernanda Gómez',
    email: 'maria@example.com',
    reason: 'freelance',
    service_id: 'landing-page',
    message: 'Hola Sebastián, necesito una landing para mi negocio de café. ¿Disponibilidad?',
    consent_at: overrides.consent_at ?? '2026-12-01T10:00:00.000Z',
    consent_version: '2026-12-01',
    status: 'new',
    idempotency_key: null,
    notified_at: null,
    notification_attempts: 0,
    notification_error_code: null,
    deleted_at: null,
    ...overrides,
  }
}

function buildHarness(overrides: Partial<MaintenanceDeps> = {}) {
  const clock = createClock(Date.parse('2026-12-13T18:00:00.000Z'))
  const db = createMemoryDb({ now: clock.now })
  const email = createFakeEmailSender()
  const log = createTestLogger()
  const handler = createMaintenanceHandler({
    config: createTestConfig(),
    db,
    email,
    log,
    newRequestId: () => '11111111-1111-4111-8111-111111111111',
    ...overrides,
  })
  return { handler, db, email, log, clock }
}

function request(method = 'GET', authorization?: string): Request {
  const headers = new Headers()
  if (authorization !== undefined) headers.set('authorization', authorization)
  return new Request(URL_UNDER_TEST, { method, headers })
}

describe('authentication', () => {
  it('answers 401 without Authorization header', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request())
    expect(response.status).toBe(401)
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('unauthorized')
  })

  it('answers 401 with a wrong secret', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('GET', 'Bearer wrong-secret'))
    expect(response.status).toBe(401)
  })

  it('answers 401 with a malformed Authorization header', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('GET', SECRET))
    expect(response.status).toBe(401)
  })

  it('answers 503 when the server has no CRON_SECRET configured', async () => {
    const harness = buildHarness({ config: createTestConfig({ cronSecret: null }) })
    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    expect(response.status).toBe(503)
  })

  it('answers 405 with Allow for POST', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('POST', `Bearer ${SECRET}`))
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET')
  })
})

describe('purge', () => {
  it('deletes messages older than 12 months', async () => {
    const harness = buildHarness()
    harness.db.messages.set(
      'old',
      seedMessage({
        id: 'old',
        created_at: new Date(harness.clock.now() - 370 * DAY_MS).toISOString(),
      }),
    )
    harness.db.messages.set('recent', seedMessage({ id: 'recent' }))

    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: { purgedMessages: number } }
    expect(MaintenanceSuccessSchema.safeParse(body).success).toBe(true)
    expect(body.data.purgedMessages).toBe(1)
    expect(harness.db.messages.has('old')).toBe(false)
    expect(harness.db.messages.has('recent')).toBe(true)
  })

  it('deletes suppressed messages after 30 days and keeps recent ones', async () => {
    const harness = buildHarness()
    const now = harness.clock.now()
    harness.db.messages.set(
      'suppressed-old',
      seedMessage({
        id: 'suppressed-old',
        created_at: new Date(now - 40 * DAY_MS).toISOString(),
        deleted_at: new Date(now - 31 * DAY_MS).toISOString(),
      }),
    )
    harness.db.messages.set(
      'suppressed-recent',
      seedMessage({
        id: 'suppressed-recent',
        created_at: new Date(now - 40 * DAY_MS).toISOString(),
        deleted_at: new Date(now - 29 * DAY_MS).toISOString(),
      }),
    )

    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as { data: { purgedMessages: number } }
    expect(body.data.purgedMessages).toBe(1)
    expect(harness.db.messages.has('suppressed-old')).toBe(false)
    expect(harness.db.messages.has('suppressed-recent')).toBe(true)
  })

  it('deletes expired throttle buckets only', async () => {
    const harness = buildHarness()
    const now = harness.clock.now()
    harness.db.buckets.set('ip:expired', { windowStart: now, hits: 1, expiresAt: now - 1000 })
    harness.db.buckets.set('ip:active', { windowStart: now, hits: 1, expiresAt: now + 1000 })

    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as { data: { purgedThrottle: number } }
    expect(body.data.purgedThrottle).toBe(1)
    expect(harness.db.buckets.has('ip:expired')).toBe(false)
    expect(harness.db.buckets.has('ip:active')).toBe(true)
  })
})

describe('notification retries', () => {
  it('retries pending notifications and marks them as notified', async () => {
    const harness = buildHarness()
    harness.db.messages.set('pending', seedMessage({ id: 'pending' }))

    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as {
      data: { notificationsRetried: number; notificationsFailed: number }
    }
    expect(body.data.notificationsRetried).toBe(1)
    expect(body.data.notificationsFailed).toBe(0)

    const row = harness.db.messages.get('pending')
    expect(row?.notified_at).not.toBeNull()
    expect(row?.notification_attempts).toBe(1)
    expect(harness.email.sent).toHaveLength(1)
    expect(harness.email.sent[0]?.replyTo).toBe('maria@example.com')
  })

  it('counts failures and keeps the row pending', async () => {
    const harness = buildHarness()
    harness.email.setResult({ ok: false, errorCode: 'email_provider_error' })
    harness.db.messages.set('pending', seedMessage({ id: 'pending' }))

    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as {
      data: { notificationsRetried: number; notificationsFailed: number }
    }
    expect(body.data.notificationsRetried).toBe(0)
    expect(body.data.notificationsFailed).toBe(1)

    const row = harness.db.messages.get('pending')
    expect(row?.notified_at).toBeNull()
    expect(row?.notification_attempts).toBe(1)
    expect(row?.notification_error_code).toBe('email_provider_error')
  })

  it('ignores rows that already reached 5 attempts', async () => {
    const harness = buildHarness()
    harness.db.messages.set('exhausted', seedMessage({ id: 'exhausted', notification_attempts: 5 }))
    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as { data: { notificationsFailed: number } }
    expect(body.data.notificationsFailed).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
  })

  it('does not retry suppressed messages', async () => {
    const harness = buildHarness()
    harness.db.messages.set(
      'suppressed',
      seedMessage({ id: 'suppressed', deleted_at: '2026-12-12T10:00:00.000Z' }),
    )
    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const body = (await response.json()) as { data: { notificationsRetried: number } }
    expect(body.data.notificationsRetried).toBe(0)
    expect(harness.email.sent).toHaveLength(0)
  })
})

describe('request budget', () => {
  it('answers 503 inside the budget when the database is slow', async () => {
    const harness = buildHarness({ budgetMs: 60 })
    harness.db.setLatency(1000)

    const startedAt = Date.now()
    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    const elapsed = Date.now() - startedAt

    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
    expect(elapsed).toBeLessThan(800)
  })
})

describe('failures', () => {
  it('answers 503 when the database is down', async () => {
    const harness = buildHarness()
    harness.db.setFailure('all')
    const response = await harness.handler(request('GET', `Bearer ${SECRET}`))
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
  })

  it('never returns personal data', async () => {
    const harness = buildHarness()
    harness.db.messages.set('pending', seedMessage({ id: 'pending' }))
    const raw = await (await harness.handler(request('GET', `Bearer ${SECRET}`))).text()
    expect(raw).not.toContain('maria@example.com')
    expect(raw).not.toContain('María Fernanda')
    expect(raw).not.toContain('landing')
    expect(raw).not.toContain(SECRET)
  })
})
