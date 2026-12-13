/**
 * `GET|HEAD|OPTIONS /api/health` - operations endpoint tests.
 */
import { describe, expect, it } from 'vitest'
import { HealthSuccessSchema } from '../shared/contact-contract'
import { createHealthHandler } from './health'
import type { HealthDeps } from './health'
import { createMemoryDb, createTestConfig, createTestLogger } from './_lib/testing'

const URL_UNDER_TEST = 'https://api.portfolio.example/api/health'
const ORIGIN = 'https://portfolio.example'

function buildHarness(overrides: Partial<HealthDeps> = {}) {
  const db = createMemoryDb()
  const log = createTestLogger()
  const handler = createHealthHandler({
    config: createTestConfig(),
    db,
    log,
    now: () => new Date('2026-12-13T18:04:11.512Z'),
    newRequestId: () => '11111111-1111-4111-8111-111111111111',
    ...overrides,
  })
  return { handler, db, log }
}

function request(method = 'GET', origin: string | null = null): Request {
  const headers = new Headers()
  if (origin) headers.set('origin', origin)
  return new Request(URL_UNDER_TEST, { method, headers })
}

describe('GET /api/health', () => {
  it('answers 200 with the documented HealthData', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request())
    expect(response.status).toBe(200)
    const body = (await response.json()) as unknown
    expect(HealthSuccessSchema.safeParse(body).success).toBe(true)
    expect(body).toMatchObject({
      ok: true,
      data: {
        status: 'ok',
        db: 'up',
        email: 'configured',
        version: '0.0.0-test',
        checkedAt: '2026-12-13T18:04:11.512Z',
      },
    })
  })

  it('never exposes configuration values', async () => {
    const harness = buildHarness()
    const raw = await (await harness.handler(request())).text()
    expect(raw).not.toContain('test-api-key')
    expect(raw).not.toContain('postgres://')
    expect(raw).not.toContain('test-cron-secret')
  })

  it('answers 503 with Retry-After when the database is down', async () => {
    const harness = buildHarness()
    harness.db.setFailure('ping')
    const response = await harness.handler(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
    const body = (await response.json()) as { ok: boolean; error: { code: string } }
    expect(body.ok).toBe(false)
    expect(body.error.code).toBe('service_unavailable')
  })

  it('reports degraded (200) when email delivery is not configured', async () => {
    const cases = [{ apiKey: null }, { from: null }, { to: null }, { driver: 'log' as const }]
    for (const email of cases) {
      const harness = buildHarness({ config: createTestConfig({ email }) })
      const response = await harness.handler(request())
      expect(response.status).toBe(200)
      const body = (await response.json()) as { data: { status: string; email: string } }
      expect(body.data.status).toBe('degraded')
      expect(body.data.email).toBe('missing')
    }
  })

  it('echoes the allowed origin and never allows credentials', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('GET', ORIGIN))
    expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN)
    expect(response.headers.get('access-control-allow-credentials')).toBeNull()
    expect(response.headers.get('vary')).toBe('Origin')
  })

  it('rejects a foreign origin with 403', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('GET', 'https://evil.example'))
    expect(response.status).toBe(403)
  })
})

describe('HEAD /api/health', () => {
  it('answers 200 without a body', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('HEAD'))
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('')
    expect(response.headers.get('x-request-id')).toBeTruthy()
  })

  it('answers 503 without a body when the database is down', async () => {
    const harness = buildHarness()
    harness.db.setFailure('ping')
    const response = await harness.handler(request('HEAD'))
    expect(response.status).toBe(503)
    expect(await response.text()).toBe('')
  })
})

describe('rate limit', () => {
  it('allows 60 checks per minute and rejects the next with Retry-After', async () => {
    const harness = buildHarness()
    for (let index = 0; index < 60; index += 1) {
      const response = await harness.handler(request())
      expect(response.status).toBe(200)
    }

    const limited = await harness.handler(request())
    expect(limited.status).toBe(429)
    const retryAfter = Number(limited.headers.get('retry-after'))
    expect(Number.isInteger(retryAfter)).toBe(true)
    expect(retryAfter).toBeGreaterThanOrEqual(1)
    expect(retryAfter).toBeLessThanOrEqual(60)

    const body = (await limited.json()) as {
      ok: boolean
      error: { code: string; retryAfterSeconds: number }
    }
    expect(body.ok).toBe(false)
    expect(body.error.code).toBe('rate_limited')
    expect(body.error.retryAfterSeconds).toBe(retryAfter)
    expect(harness.log.entries.some((entry) => entry.event === 'throttle.rejected')).toBe(true)
  })

  it('leaves monitors far below the quota', async () => {
    const harness = buildHarness()
    for (let index = 0; index < 5; index += 1) {
      expect((await harness.handler(request())).status).toBe(200)
    }
  })

  it('keeps the bucket per IP', async () => {
    const harness = buildHarness()
    for (let index = 0; index < 60; index += 1) {
      await harness.handler(request())
    }
    expect((await harness.handler(request())).status).toBe(429)

    const headers = new Headers({ 'x-real-ip': '198.51.100.7' })
    const otherIp = await harness.handler(new Request(URL_UNDER_TEST, { method: 'GET', headers }))
    expect(otherIp.status).toBe(200)
  })

  it('fails open when the counter table is unavailable', async () => {
    const harness = buildHarness()
    harness.db.setFailure('throttle')
    const response = await harness.handler(request())
    expect(response.status).toBe(200)
    expect(harness.log.entries.some((entry) => entry.event === 'throttle.error')).toBe(true)
  })
})

describe('request budget', () => {
  it('answers 503 before the budget expires with a slow database', async () => {
    const harness = buildHarness({ budgetMs: 60 })
    harness.db.setLatency(1000)

    const startedAt = Date.now()
    const response = await harness.handler(request())
    const elapsed = Date.now() - startedAt

    expect(response.status).toBe(503)
    expect(elapsed).toBeLessThan(800)
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('service_unavailable')
  })
})

describe('method policy', () => {
  it('answers 405 with Allow for POST', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('POST'))
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, HEAD, OPTIONS')
  })

  it('answers 204 on preflight with the health methods', async () => {
    const harness = buildHarness()
    const response = await harness.handler(request('OPTIONS', ORIGIN))
    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-methods')).toBe('GET, HEAD, OPTIONS')
  })
})
