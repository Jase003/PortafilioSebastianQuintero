/**
 * Method router: resolution, `405` with `Allow` and OPTIONS delegation.
 */
import { describe, expect, it } from 'vitest'
import { createRequestContext } from './http'
import { createMethodRouter } from './router'

const CONTEXT = createRequestContext(new Request('https://api.example.com/api/contact'), {
  route: '/api/contact',
  allowedOrigins: ['https://example.com'],
  requestId: '11111111-1111-4111-8111-111111111111',
})

function request(method: string): Request {
  return new Request('https://api.example.com/api/contact', { method })
}

describe('createMethodRouter', () => {
  it('resolves the handler for the request method', async () => {
    const router = createMethodRouter({
      methods: {
        POST: () => new Response('post', { status: 201 }),
        OPTIONS: () => new Response(null, { status: 204 }),
      },
    })
    const response = await router.handle(request('POST'), CONTEXT)
    expect(response.status).toBe(201)
    expect(await response.text()).toBe('post')
  })

  it('normalizes lowercase methods', async () => {
    const router = createMethodRouter({
      methods: { GET: () => new Response('ok') },
    })
    const response = await router.handle(request('get'), CONTEXT)
    expect(response.status).toBe(200)
  })

  it('answers 405 with a sorted Allow header for unsupported methods', async () => {
    const router = createMethodRouter({
      methods: {
        POST: () => new Response(null, { status: 204 }),
        OPTIONS: () => new Response(null, { status: 204 }),
      },
    })
    const response = await router.handle(request('DELETE'), CONTEXT)
    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('OPTIONS, POST')
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('method_not_allowed')
    expect(response.headers.get('x-request-id')).toBe(CONTEXT.requestId)
  })

  it('exposes the allowed methods', () => {
    const router = createMethodRouter({
      methods: { GET: () => new Response(null), HEAD: () => new Response(null) },
    })
    expect(router.allowedMethods).toEqual(['GET', 'HEAD'])
  })

  it('supports a custom 405 builder', async () => {
    const router = createMethodRouter({
      methods: { GET: () => new Response('ok') },
      onMethodNotAllowed: (_context, allowed) =>
        new Response(`allow:${allowed.join('|')}`, { status: 405 }),
    })
    const response = await router.handle(request('PUT'), CONTEXT)
    expect(await response.text()).toBe('allow:GET')
  })
})
