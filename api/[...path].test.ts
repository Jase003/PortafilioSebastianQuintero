/**
 * Catch-all for unknown `/api/*` routes: contract envelope, CORS and `Vary`.
 */
import { describe, expect, it } from 'vitest'
import { ApiFailureSchema } from '../shared/contact-contract'
import { createNotFoundHandler } from './[...path]'
import { createTestConfig, createTestLogger } from './_lib/testing'

const ORIGIN = 'https://portfolio.example'
const UNKNOWN_URL = 'https://api.portfolio.example/api/unexpected/path'

function buildHandler(overrides: Parameters<typeof createNotFoundHandler>[0] = {}) {
  const log = createTestLogger()
  const handler = createNotFoundHandler({
    config: createTestConfig(),
    log,
    newRequestId: () => '11111111-1111-4111-8111-111111111111',
    ...overrides,
  })
  return { handler, log }
}

function request(method = 'GET', origin: string | null = null): Request {
  const headers = new Headers()
  if (origin) headers.set('origin', origin)
  return new Request(UNKNOWN_URL, { method, headers })
}

describe('unknown /api/* routes', () => {
  it('answers 404 not_found inside the ApiFailure envelope', async () => {
    const { handler } = buildHandler()
    const response = await handler(request())
    expect(response.status).toBe(404)

    const body = (await response.json()) as unknown
    expect(ApiFailureSchema.safeParse(body).success).toBe(true)
    expect(body).toMatchObject({
      ok: false,
      error: {
        code: 'not_found',
        requestId: '11111111-1111-4111-8111-111111111111',
      },
    })
  })

  it('keeps the security headers and Vary: Origin', async () => {
    const { handler } = buildHandler()
    const response = await handler(request())
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    expect(response.headers.get('vary')).toBe('Origin')
    expect(response.headers.get('x-request-id')).toBe('11111111-1111-4111-8111-111111111111')
  })

  it('echoes the origin only when it is allowed', async () => {
    const { handler } = buildHandler()
    const allowed = await handler(request('GET', ORIGIN))
    expect(allowed.status).toBe(404)
    expect(allowed.headers.get('access-control-allow-origin')).toBe(ORIGIN)

    const foreign = await handler(request('GET', 'https://evil.example'))
    expect(foreign.status).toBe(403)
    expect(foreign.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('answers OPTIONS and POST with the same 404 envelope', async () => {
    const { handler } = buildHandler()
    for (const method of ['OPTIONS', 'POST', 'DELETE']) {
      const response = await handler(request(method, ORIGIN))
      expect(response.status).toBe(404)
      const body = (await response.json()) as { error: { code: string } }
      expect(body.error.code).toBe('not_found')
    }
  })

  it('strips the body for HEAD', async () => {
    const { handler } = buildHandler()
    const response = await handler(request('HEAD', ORIGIN))
    expect(response.status).toBe(404)
    expect(await response.text()).toBe('')
  })

  it('still answers 404 when the environment is incomplete', async () => {
    const { handler } = buildHandler({ config: null })
    const response = await handler(request('GET', ORIGIN))
    expect(response.status).toBe(404)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('not_found')
  })

  it('never logs the requested path', async () => {
    const { handler, log } = buildHandler()
    await handler(request('GET', ORIGIN))
    const serialized = JSON.stringify(log.entries)
    expect(serialized).not.toContain('unexpected')
    expect(log.entries.some((entry) => entry.event === 'request.completed')).toBe(true)
  })
})
