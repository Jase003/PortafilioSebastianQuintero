/**
 * Resend transport: request shape, error mapping and no-PII logging.
 */
import { describe, expect, it } from 'vitest'
import type { ApiConfig } from './config'
import { createEmailSender, isEmailConfigured } from './email'
import type { EmailMessage } from './email'
import { createTestConfig, createTestLogger } from './testing'

const MESSAGE: EmailMessage = {
  to: 'owner@example.com',
  from: 'contacto@example.com',
  fromName: 'Portafolio',
  replyTo: 'maria@example.com',
  subject: 'Nuevo contacto: Proyecto freelance',
  text: 'Nombre: María\nCorreo: maria@example.com\nHola',
}

function config(overrides: Partial<ApiConfig['email']> = {}, driver: 'resend' | 'log' = 'resend') {
  return createTestConfig({ email: { driver, ...overrides } })
}

function jsonResponse(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('isEmailConfigured', () => {
  it('reports the log driver as missing and a complete resend configuration as configured', () => {
    // The log driver never delivers, so the healthcheck must not claim it works.
    expect(isEmailConfigured(config({}, 'log'))).toBe(false)
    expect(isEmailConfigured(config())).toBe(true)
  })

  it('is false when a required resend value is missing', () => {
    expect(isEmailConfigured(config({ apiKey: null }))).toBe(false)
    expect(isEmailConfigured(config({ from: null }))).toBe(false)
    expect(isEmailConfigured(config({ to: null }))).toBe(false)
  })
})

describe('createEmailSender (resend)', () => {
  it('posts the documented payload to the Resend API', async () => {
    const log = createTestLogger()
    const captured: { url: string; init: RequestInit }[] = []
    const sender = createEmailSender(config(), log, {
      fetchImpl: async (url, init) => {
        captured.push({ url, init })
        return jsonResponse(200, { id: 'email-id' })
      },
    })

    const result = await sender.send(MESSAGE)
    expect(result).toEqual({ ok: true })
    expect(captured[0]?.url).toBe('https://api.resend.com/emails')
    expect(captured[0]?.init.method).toBe('POST')

    const headers = new Headers(captured[0]?.init.headers)
    expect(headers.get('authorization')).toBe('Bearer test-api-key')
    expect(JSON.parse(String(captured[0]?.init.body))).toEqual({
      from: 'Portafolio <contacto@example.com>',
      to: ['owner@example.com'],
      subject: MESSAGE.subject,
      text: MESSAGE.text,
      reply_to: 'maria@example.com',
    })
  })

  it('maps provider statuses to internal codes', async () => {
    const cases: Array<[number, string]> = [
      [401, 'email_auth'],
      [403, 'email_auth'],
      [429, 'email_rate_limited'],
      [422, 'email_rejected'],
      [400, 'email_rejected'],
      [500, 'email_provider_error'],
      [503, 'email_provider_error'],
    ]
    for (const [status, errorCode] of cases) {
      const sender = createEmailSender(config(), createTestLogger(), {
        fetchImpl: async () => jsonResponse(status),
      })
      expect(await sender.send(MESSAGE)).toEqual({ ok: false, errorCode })
    }
  })

  it('maps network failures to email_network', async () => {
    const sender = createEmailSender(config(), createTestLogger(), {
      fetchImpl: async () => {
        throw new Error('getaddrinfo ENOTFOUND api.resend.com')
      },
    })
    expect(await sender.send(MESSAGE)).toEqual({ ok: false, errorCode: 'email_network' })
  })

  it('aborts after the timeout and maps it to email_timeout', async () => {
    const sender = createEmailSender(config(), createTestLogger(), {
      fetchImpl: (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            const error = new Error('aborted')
            error.name = 'AbortError'
            reject(error)
          })
        }),
      timeoutMs: 5,
    })
    expect(await sender.send(MESSAGE, 5)).toEqual({ ok: false, errorCode: 'email_timeout' })
  })

  it('reports a missing API key without calling the provider', async () => {
    let called = false
    const sender = createEmailSender(config({ apiKey: null }), createTestLogger(), {
      fetchImpl: async () => {
        called = true
        return jsonResponse(200)
      },
    })
    expect(await sender.send(MESSAGE)).toEqual({ ok: false, errorCode: 'email_not_configured' })
    expect(called).toBe(false)
  })

  it('refuses to call the provider when the sender or the recipient is missing', async () => {
    for (const overrides of [{ from: null }, { to: null }]) {
      let called = false
      const sender = createEmailSender(config(overrides), createTestLogger(), {
        fetchImpl: async () => {
          called = true
          return jsonResponse(200)
        },
      })
      // A degraded start must fail explicitly instead of faking a delivery.
      expect(await sender.send(MESSAGE)).toEqual({ ok: false, errorCode: 'email_not_configured' })
      expect(called).toBe(false)
    }
  })

  it('never logs personal data or the provider body', async () => {
    const log = createTestLogger()
    const sender = createEmailSender(config(), log, {
      fetchImpl: async () => jsonResponse(500, { message: 'recipient maria@example.com rejected' }),
    })
    await sender.send(MESSAGE)

    const serialized = JSON.stringify(log.entries)
    expect(serialized).not.toContain('maria@example.com')
    expect(serialized).not.toContain('owner@example.com')
  })
})

describe('createEmailSender (log driver)', () => {
  it('does not call the provider and records no PII', async () => {
    const log = createTestLogger()
    let called = false
    const sender = createEmailSender(config({}, 'log'), log, {
      fetchImpl: async () => {
        called = true
        return jsonResponse(200)
      },
    })
    expect(await sender.send(MESSAGE)).toEqual({ ok: true })
    expect(called).toBe(false)
    expect(log.entries[0]?.event).toBe('email.logged')
    expect(JSON.stringify(log.entries)).not.toContain('maria@example.com')
  })
})
