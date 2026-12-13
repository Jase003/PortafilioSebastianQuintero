/**
 * Test doubles for the API.
 *
 * Test-only module (never imported by a handler): an in-memory implementation of
 * the exact statements the service layer issues, plus small factories for the
 * configuration, the email sender and the logger. No network, no database.
 */
import type { ApiConfig } from './config'
import type { QueryParams, SqlClient } from './db'
import { DatabaseUnavailableError, DEFAULT_DB_TIMEOUT_MS } from './db'
import type { EmailMessage, EmailSender, EmailSendResult } from './email'
import type { LogEntry, Logger } from './log'

export type FailureMode =
  'all' | 'none' | 'throttle' | 'insert' | 'select' | 'update' | 'delete' | 'pending' | 'ping'

export type MemoryMessage = {
  id: string
  created_at: string
  name: string
  email: string
  reason: string
  service_id: string | null
  message: string
  consent_at: string
  consent_version: string
  status: string
  idempotency_key: string | null
  notified_at: string | null
  notification_attempts: number
  notification_error_code: string | null
  deleted_at: string | null
}

export type MemoryBucket = {
  windowStart: number
  hits: number
  expiresAt: number
}

export type MemoryDb = SqlClient & {
  messages: Map<string, MemoryMessage>
  buckets: Map<string, MemoryBucket>
  statements: string[]
  setFailure(mode: FailureMode): void
  advanceTo(epochMs: number): void
  /**
   * Simulates a slow database. Each query waits `latencyMs`; when the caller's
   * timeout is shorter, it rejects with `db_timeout` after that timeout, which
   * is how the deadline tests prove the request stays inside its budget.
   */
  setLatency(latencyMs: number): void
}

export type MemoryDbOptions = {
  now?: () => number
}

const MONTH_MS = 30 * 24 * 60 * 60 * 1000

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function classify(text: string): FailureMode {
  if (text.startsWith('insert into contact_throttle')) return 'throttle'
  if (text.startsWith('insert into contact_messages')) return 'insert'
  if (text.startsWith('update contact_messages')) return 'update'
  if (text.startsWith('delete from')) return 'delete'
  if (text.startsWith('select 1')) return 'ping'
  if (text.startsWith('select id, name, email')) return 'pending'
  return 'select'
}

export function createMemoryDb(options: MemoryDbOptions = {}): MemoryDb {
  const messages = new Map<string, MemoryMessage>()
  const buckets = new Map<string, MemoryBucket>()
  const statements: string[] = []
  let clock = options.now ?? (() => Date.now())
  let failure: FailureMode = 'none'
  let latencyMs = 0

  const iso = (epochMs: number): string => new Date(epochMs).toISOString()

  const upsertBucket = (
    key: string,
    windowSeconds: number,
  ): { hits: number; retry_after_seconds: number } => {
    const now = clock()
    const windowMs = windowSeconds * 1000
    const existing = buckets.get(key)
    if (!existing) {
      buckets.set(key, { windowStart: now, hits: 1, expiresAt: now + 3_600_000 })
      return { hits: 1, retry_after_seconds: Math.max(1, windowSeconds) }
    }
    const expired = existing.windowStart < now - windowMs
    const hits = expired ? 1 : Math.min(existing.hits + 1, 1000)
    const windowStart = expired ? now : existing.windowStart
    buckets.set(key, {
      windowStart,
      hits,
      expiresAt: Math.max(existing.expiresAt, now + 3_600_000),
    })
    const remaining = Math.ceil((windowStart + windowMs - now) / 1000)
    return { hits, retry_after_seconds: Math.max(1, remaining) }
  }

  const insertMessage = (params: QueryParams): MemoryMessage[] => {
    // 8 params = with idempotency key, 7 = without it.
    const hasKey = params.length === 8
    const [id, name, email, reason, serviceId, message, consentVersion, idempotencyKey] =
      params as [string, string, string, string, string | null, string, string, string?]
    if (hasKey && idempotencyKey) {
      for (const row of messages.values()) {
        if (row.idempotency_key === idempotencyKey) return []
      }
    }
    const now = iso(clock())
    const row: MemoryMessage = {
      id,
      created_at: now,
      name,
      email,
      reason,
      service_id: serviceId ?? null,
      message,
      consent_at: now,
      consent_version: consentVersion,
      status: 'new',
      idempotency_key: hasKey ? (idempotencyKey ?? null) : null,
      notified_at: null,
      notification_attempts: 0,
      notification_error_code: null,
      deleted_at: null,
    }
    messages.set(row.id, row)
    return [row]
  }

  const query = async <T = Record<string, unknown>>(
    sql: string,
    params: QueryParams = [],
    timeoutMs?: number,
  ): Promise<T[]> => {
    if (latencyMs > 0) {
      const allowed = Math.max(1, Math.floor(timeoutMs ?? DEFAULT_DB_TIMEOUT_MS))
      if (allowed <= latencyMs) {
        await delay(allowed)
        throw new DatabaseUnavailableError('db_timeout')
      }
      await delay(latencyMs)
    }

    const text = sql.trim().replace(/\s+/g, ' ').toLowerCase()
    statements.push(text)

    const category = classify(text)
    if (failure === 'all' || failure === category) {
      throw new DatabaseUnavailableError('db_error')
    }

    if (category === 'throttle') {
      const [key, windowSeconds] = params as [string, number]
      return [upsertBucket(key, windowSeconds)] as T[]
    }

    if (category === 'insert') {
      return insertMessage(params) as T[]
    }

    if (category === 'update') {
      const [id, errorCode] = params as [string, string | undefined]
      const row = messages.get(id)
      if (!row) return [] as T[]
      row.notification_attempts = Math.min(row.notification_attempts + 1, 5)
      if (text.includes('set notified_at')) {
        row.notified_at = iso(clock())
        row.notification_error_code = null
      } else if (typeof errorCode === 'string') {
        row.notification_error_code = errorCode
      }
      return [{ id: row.id }] as T[]
    }

    if (category === 'delete') {
      const now = clock()
      const removed: Record<string, number>[] = []
      if (text.includes('contact_messages')) {
        for (const [id, row] of messages) {
          const created = new Date(row.created_at).getTime()
          const deleted = row.deleted_at ? new Date(row.deleted_at).getTime() : null
          const oldEnough = created < now - 12 * MONTH_MS
          const suppressedLongAgo = deleted !== null && deleted < now - MONTH_MS
          if (oldEnough || suppressedLongAgo) {
            messages.delete(id)
            removed.push({ purged: 1 })
          }
        }
      } else {
        for (const [key, bucket] of buckets) {
          if (bucket.expiresAt < now) {
            buckets.delete(key)
            removed.push({ purged: 1 })
          }
        }
      }
      return removed as T[]
    }

    if (category === 'ping') {
      return [{ ok: 1 }] as T[]
    }

    if (category === 'pending') {
      const [limit] = params as [number]
      return [...messages.values()]
        .filter(
          (row) =>
            row.notified_at === null && row.deleted_at === null && row.notification_attempts < 5,
        )
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .slice(0, limit)
        .map((row) => ({ ...row })) as T[]
    }

    // `select id, created_at from contact_messages where idempotency_key = $1`
    const [key] = params as [string]
    const found = [...messages.values()].find((row) => row.idempotency_key === key)
    return (found ? [{ id: found.id, created_at: found.created_at }] : []) as T[]
  }

  return {
    messages,
    buckets,
    statements,
    query,
    setFailure(mode: FailureMode) {
      failure = mode
    },
    advanceTo(epochMs: number) {
      clock = () => epochMs
    },
    setLatency(nextLatencyMs) {
      latencyMs = Math.max(0, Math.floor(nextLatencyMs))
    },
  }
}

export type FakeEmailSender = EmailSender & {
  sent: EmailMessage[]
  setResult(result: EmailSendResult): void
}

export function createFakeEmailSender(initial: EmailSendResult = { ok: true }): FakeEmailSender {
  let result = initial
  const sent: EmailMessage[] = []
  return {
    sent,
    setResult(next) {
      result = next
    },
    async send(message) {
      sent.push(message)
      return result
    },
  }
}

export type TestLogger = Logger & { entries: LogEntry[] }

export function createTestLogger(): TestLogger {
  const entries: LogEntry[] = []
  const push = (entry: LogEntry): void => {
    entries.push(entry)
  }
  return {
    entries,
    info: (event, fields) =>
      push({ ts: new Date().toISOString(), level: 'info', event, ...fields }),
    warn: (event, fields) =>
      push({ ts: new Date().toISOString(), level: 'warn', event, ...fields }),
    error: (event, fields) =>
      push({ ts: new Date().toISOString(), level: 'error', event, ...fields }),
  }
}

export type TestConfigOverrides = Partial<Omit<ApiConfig, 'email'>> & {
  email?: Partial<ApiConfig['email']>
}

export function createTestConfig(overrides: TestConfigOverrides = {}): ApiConfig {
  return {
    databaseUrl: 'postgres://example.invalid/test',
    allowedOrigins: ['https://portfolio.example', 'http://localhost:5173'],
    ipHashPepper: 'test-pepper',
    cronSecret: 'test-cron-secret',
    appVersion: '0.0.0-test',
    policyVersion: null,
    ...overrides,
    email: {
      driver: 'resend',
      apiKey: 'test-api-key',
      from: 'contacto@example.com',
      fromName: 'Portafolio',
      to: 'owner@example.com',
      ...overrides.email,
    },
  }
}

/** Detached clock helper for tests that need to travel in time. */
export function createClock(startMs = Date.parse('2026-12-13T18:00:00.000Z')) {
  let current = startMs
  return {
    now: () => current,
    advance(ms: number) {
      current += ms
      return current
    },
    set(ms: number) {
      current = ms
      return current
    },
  }
}
