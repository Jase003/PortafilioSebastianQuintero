/**
 * HTTP primitives: CORS policy, body limits, form coercion and envelopes.
 */
import { describe, expect, it } from 'vitest'
import {
  coerceFormValues,
  createFallbackContext,
  createRequestContext,
  errorResponse,
  extractClientIp,
  headOf,
  HttpError,
  isOriginAllowed,
  jsonError,
  jsonSuccess,
  methodNotAllowedResponse,
  normalizeOrigin,
  preflightResponse,
  readRequestBody,
  redirectResponse,
} from './http'

const ORIGIN = 'https://portfolio.example'
const ALLOWED = [ORIGIN, 'http://localhost:5173']

function context(origin: string | null = ORIGIN) {
  const headers = new Headers()
  if (origin) headers.set('origin', origin)
  return createRequestContext(
    new Request('https://api.portfolio.example/api/contact', { headers }),
    {
      route: '/api/contact',
      allowedOrigins: ALLOWED,
      requestId: '11111111-1111-4111-8111-111111111111',
    },
  )
}

describe('origin policy', () => {
  it('normalizes origins and rejects non-http values', () => {
    expect(normalizeOrigin('https://Portfolio.Example/')).toBe('https://portfolio.example')
    expect(normalizeOrigin('null')).toBeNull()
    expect(normalizeOrigin('not a url')).toBeNull()
    expect(normalizeOrigin('ftp://example.com')).toBeNull()
  })

  it('allows requests without Origin', () => {
    expect(isOriginAllowed(null, ALLOWED)).toBe(true)
  })

  it('allows listed origins only', () => {
    expect(isOriginAllowed(ORIGIN, ALLOWED)).toBe(true)
    expect(isOriginAllowed('http://localhost:5173', ALLOWED)).toBe(true)
    expect(isOriginAllowed('https://evil.example', ALLOWED)).toBe(false)
    expect(isOriginAllowed('null', ALLOWED)).toBe(false)
  })

  it('marks a rejected origin in the context', () => {
    expect(context().allowedOrigin).toBe(ORIGIN)
    expect(context().originRejected).toBe(false)
    expect(context('https://evil.example').originRejected).toBe(true)
    expect(context('https://evil.example').allowedOrigin).toBeNull()
  })

  it('never emits Access-Control-Allow-Credentials', () => {
    const response = preflightResponse(context(), 'POST, OPTIONS')
    expect(response.status).toBe(204)
    expect(response.headers.get('access-control-allow-credentials')).toBeNull()
    expect(response.headers.get('vary')).toBe('Origin')
  })

  it('omits CORS headers when the origin is rejected', () => {
    const response = jsonError(context('https://evil.example'), 403, 'forbidden_origin')
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
  })
})

describe('client ip resolution', () => {
  function headers(entries: Record<string, string>): Headers {
    return new Headers(entries)
  }

  it('prefers a valid x-real-ip over x-forwarded-for', () => {
    expect(
      extractClientIp(
        headers({
          'x-real-ip': '198.51.100.7',
          'x-forwarded-for': '203.0.113.9, 10.0.0.1',
        }),
      ),
    ).toBe('198.51.100.7')
  })

  it('falls back to the first valid x-forwarded-for entry', () => {
    expect(extractClientIp(headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))).toBe(
      '203.0.113.9',
    )
    expect(extractClientIp(headers({ 'x-forwarded-for': 'garbage, 203.0.113.9' }))).toBe(
      '203.0.113.9',
    )
  })

  it('skips malformed values instead of using them as bucket keys', () => {
    expect(
      extractClientIp(
        headers({
          'x-real-ip': 'not-an-ip',
          'x-forwarded-for': '203.0.113.9:443, 198.51.100.4',
        }),
      ),
    ).toBe('198.51.100.4')
  })

  it('accepts IPv6 addresses', () => {
    expect(extractClientIp(headers({ 'x-real-ip': '2001:db8::1' }))).toBe('2001:db8::1')
    expect(extractClientIp(headers({ 'x-forwarded-for': '2001:db8::2, 10.0.0.1' }))).toBe(
      '2001:db8::2',
    )
  })

  it('uses the provider headers only when the generic ones are unusable', () => {
    expect(
      extractClientIp(
        headers({
          'x-forwarded-for': 'garbage',
          'x-vercel-forwarded-for': '198.51.100.4',
          'cf-connecting-ip': '198.51.100.5',
        }),
      ),
    ).toBe('198.51.100.4')
  })

  it('returns "unknown" when no header carries a valid address', () => {
    expect(extractClientIp(new Headers())).toBe('unknown')
    expect(
      extractClientIp(
        headers({
          'x-real-ip': '<script>',
          'x-forwarded-for': '  ,  ',
          'cf-connecting-ip': 'localhost',
        }),
      ),
    ).toBe('unknown')
  })
})

describe('body handling', () => {
  function bodyRequest(body: string, contentType: string | null): Request {
    const headers = new Headers()
    if (contentType) headers.set('content-type', contentType)
    return new Request('https://api.portfolio.example/api/contact', {
      method: 'POST',
      headers,
      body,
    })
  }

  it('parses JSON bodies', async () => {
    const parsed = await readRequestBody(bodyRequest('{"a":1}', 'application/json'))
    expect(parsed).toEqual({ kind: 'json', payload: { a: 1 } })
  })

  it('accepts charset parameters', async () => {
    const parsed = await readRequestBody(bodyRequest('{"a":1}', 'application/json; charset=utf-8'))
    expect(parsed.kind).toBe('json')
  })

  it('rejects missing or unsupported content types with 415', async () => {
    for (const contentType of [null, 'text/plain', 'multipart/form-data; boundary=x']) {
      await expect(readRequestBody(bodyRequest('{"a":1}', contentType))).rejects.toMatchObject({
        status: 415,
        code: 'unsupported_media_type',
      })
    }
  })

  it('rejects bodies over 16 KB with 413', async () => {
    const body = JSON.stringify({ message: 'm'.repeat(20_000) })
    await expect(readRequestBody(bodyRequest(body, 'application/json'))).rejects.toBeInstanceOf(
      HttpError,
    )
    await expect(readRequestBody(bodyRequest(body, 'application/json'))).rejects.toMatchObject({
      status: 413,
      code: 'payload_too_large',
    })
  })

  it('rejects malformed and empty JSON with 400', async () => {
    for (const body of ['{not-json', '', '   ']) {
      await expect(readRequestBody(bodyRequest(body, 'application/json'))).rejects.toMatchObject({
        status: 400,
        code: 'malformed_body',
      })
    }
  })

  it('coerces form values (empty → absent, consent, formElapsedMs)', () => {
    const values = coerceFormValues(
      new URLSearchParams({
        name: 'María',
        email: '',
        consent: 'on',
        formElapsedMs: '42000',
        website: '',
      }),
    )
    expect(values).toEqual({ name: 'María', consent: true, formElapsedMs: 42_000 })

    expect(coerceFormValues(new URLSearchParams({ consent: '1' }))).toEqual({ consent: true })
    expect(coerceFormValues(new URLSearchParams({ consent: 'true' }))).toEqual({ consent: true })
    expect(coerceFormValues(new URLSearchParams({ consent: 'false' }))).toEqual({ consent: false })
    expect(coerceFormValues(new URLSearchParams({ formElapsedMs: 'abc' }))).toEqual({})
  })

  it('parses urlencoded bodies through the same coercion', async () => {
    const parsed = await readRequestBody(
      bodyRequest(
        'consent=on&formElapsedMs=5000&name=Mar%C3%ADa',
        'application/x-www-form-urlencoded',
      ),
    )
    expect(parsed).toEqual({
      kind: 'form',
      payload: { consent: true, formElapsedMs: 5000, name: 'María' },
    })
  })
})

describe('responses', () => {
  it('wraps success payloads with ok/data and security headers', async () => {
    const response = jsonSuccess(context(), { hello: 'world' })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    expect(response.headers.get('x-request-id')).toBe('11111111-1111-4111-8111-111111111111')
    expect(await response.json()).toEqual({ ok: true, data: { hello: 'world' } })
  })

  it('builds the documented error envelope', async () => {
    const response = jsonError(context(), 429, 'rate_limited', { retryAfterSeconds: 42 })
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('42')
    expect(await response.json()).toEqual({
      ok: false,
      error: {
        code: 'rate_limited',
        message: 'Espera un momento antes de volver a enviar.',
        requestId: '11111111-1111-4111-8111-111111111111',
        retryAfterSeconds: 42,
      },
    })
  })

  it('rounds retryAfterSeconds up and never below 1', async () => {
    const response = jsonError(context(), 429, 'rate_limited', { retryAfterSeconds: 0.2 })
    expect(response.headers.get('retry-after')).toBe('1')
  })

  it('adds the Allow header on 405', async () => {
    const response = methodNotAllowedResponse(context(), ['POST', 'OPTIONS'])
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('OPTIONS, POST')
  })

  it('renders HTML for the no-JS branch without echoing values', async () => {
    const htmlContext = createRequestContext(
      new Request('https://api.portfolio.example/api/contact', {
        method: 'POST',
        headers: { accept: 'text/html' },
      }),
      { route: '/api/contact', allowedOrigins: ALLOWED, requestId: 'x' },
    )
    const response = errorResponse(htmlContext, 422, 'validation_error', {
      fields: [{ field: 'message', code: 'too_short', message: 'El mensaje <es> corto.' }],
    })
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8')
    const html = await response.text()
    expect(html).toContain('&lt;es&gt;')
    expect(html).not.toContain('<es>')
  })

  it('builds a 303 with the thanks location', () => {
    const response = redirectResponse(context(), `${ORIGIN}/contacto/gracias/`)
    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe(`${ORIGIN}/contacto/gracias/`)
  })

  it('strips the body for HEAD', async () => {
    const response = headOf(jsonSuccess(context(), { hello: 'world' }))
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('')
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8')
  })

  it('provides a fallback context without CORS echo', () => {
    const fallback = createFallbackContext(
      new Request('https://api.portfolio.example/api/health'),
      '/api/health',
    )
    expect(fallback.allowedOrigin).toBeNull()
    expect(fallback.requestId).toMatch(/^[0-9a-f-]{36}$/)
  })
})
