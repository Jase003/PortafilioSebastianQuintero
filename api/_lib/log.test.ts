/**
 * Logger allow-list: the PII guard of the whole API (NFR-05, RT-10).
 */
import { describe, expect, it } from 'vitest'
import { createLogger, errorCodeOf } from './log'
import type { LogEntry } from './log'

function collector() {
  const entries: LogEntry[] = []
  return { entries, sink: (entry: LogEntry) => entries.push(entry) }
}

describe('structured logger', () => {
  it('writes ts, level, event and allow-listed fields', () => {
    const { entries, sink } = collector()
    const logger = createLogger(sink, () => new Date('2026-12-13T18:00:00.000Z'))
    logger.info('request.completed', {
      requestId: 'req-1',
      route: '/api/contact',
      method: 'POST',
      status: 200,
      durationMs: 12,
      errorCode: 'none',
    })
    expect(entries).toEqual([
      {
        ts: '2026-12-13T18:00:00.000Z',
        level: 'info',
        event: 'request.completed',
        requestId: 'req-1',
        route: '/api/contact',
        method: 'POST',
        status: 200,
        durationMs: 12,
        errorCode: 'none',
      },
    ])
  })

  it('drops personal data even if a caller passes it', () => {
    const { entries, sink } = collector()
    const logger = createLogger(sink)
    // Simulates a careless caller: nothing of this may reach the sink.
    const unsafe = {
      name: 'María Fernanda Gómez',
      email: 'maria@example.com',
      message: 'Hola, necesito una landing',
      ip: '190.0.0.1',
      userAgent: 'Mozilla/5.0',
      requestId: 'req-1',
    } as unknown as Parameters<typeof logger.info>[1]
    logger.info('contact.received', unsafe)

    const serialized = JSON.stringify(entries)
    expect(serialized).not.toContain('María')
    expect(serialized).not.toContain('maria@example.com')
    expect(serialized).not.toContain('landing')
    expect(serialized).not.toContain('190.0.0.1')
    expect(serialized).not.toContain('Mozilla')
    expect(entries[0]?.requestId).toBe('req-1')
  })

  it('redacts email-looking values inside allowed fields', () => {
    const { entries, sink } = collector()
    const logger = createLogger(sink)
    logger.warn('contact.rejected', { field: 'maria@example.com' })
    expect(entries[0]?.field).toBe('[redacted]')
  })

  it('truncates long values', () => {
    const { entries, sink } = collector()
    const logger = createLogger(sink)
    logger.error('x', { errorCode: 'a'.repeat(400) })
    expect((entries[0]?.errorCode as string).length).toBe(120)
  })

  it('never breaks a request when the sink throws', () => {
    const logger = createLogger(() => {
      throw new Error('boom')
    })
    expect(() => logger.info('x', { status: 1 })).not.toThrow()
  })

  it('ignores non-scalar values', () => {
    const { entries, sink } = collector()
    const logger = createLogger(sink)
    logger.info('x', { status: { nested: true } as unknown as number })
    expect(entries[0]).not.toHaveProperty('status')
  })
})

describe('errorCodeOf', () => {
  it('uses safe codes and never leaks messages', () => {
    expect(errorCodeOf({ code: 'db_timeout' })).toBe('db_timeout')
    expect(errorCodeOf(Object.assign(new Error('postgres://secret'), { code: 'db_error' }))).toBe(
      'db_error',
    )
    expect(errorCodeOf(new Error('something with maria@example.com'))).toBe('internal_error')
    expect(errorCodeOf('a string')).toBe('internal_error')
    expect(errorCodeOf(null, 'fallback_code')).toBe('fallback_code')
  })
})
