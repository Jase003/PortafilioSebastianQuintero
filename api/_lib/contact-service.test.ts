/**
 * Domain service: persistence, idempotency, notification bookkeeping and the
 * cron-backstop helpers (no network, no database).
 */
import { describe, expect, it } from 'vitest'
import type { ContactRequest } from '../../shared/contact-contract'
import {
  buildNotification,
  findContactByKey,
  notifyPersistedContact,
  PersistConflictError,
  persistContact,
  purgeExpiredData,
  retryPendingNotifications,
  toIsoString,
} from './contact-service'
import { createFakeEmailSender, createMemoryDb, createTestConfig } from './testing'

const REQUEST: ContactRequest = {
  name: 'María Fernanda Gómez',
  email: 'maria@example.com',
  reason: 'freelance',
  serviceId: 'landing-page',
  message: 'Hola Sebastián, necesito una landing para mi negocio de café. ¿Disponibilidad?',
  consent: true,
  policyVersion: '2026-12-01',
  formElapsedMs: 42_000,
}

const ID = '00000000-0000-4000-8000-000000000001'

describe('persistContact', () => {
  it('inserts the message and returns the database timestamp', async () => {
    const db = createMemoryDb()
    const persisted = await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })
    expect(persisted).toEqual({
      id: ID,
      receivedAt: expect.any(String),
      duplicate: false,
    })
    const row = db.messages.get(ID)
    expect(row).toMatchObject({
      name: REQUEST.name,
      email: REQUEST.email,
      reason: 'freelance',
      service_id: 'landing-page',
      consent_version: REQUEST.policyVersion,
      status: 'new',
      notified_at: null,
      notification_attempts: 0,
    })
    // Server clock for the consent evidence, never a client value.
    expect(row?.consent_at).toBe(row?.created_at)
  })

  it('returns duplicate: true for a repeated idempotency key', async () => {
    const db = createMemoryDb()
    const first = await persistContact(db, {
      id: ID,
      request: REQUEST,
      idempotencyKey: 'abcdefgh',
    })
    const second = await persistContact(db, {
      id: '00000000-0000-4000-8000-000000000002',
      request: REQUEST,
      idempotencyKey: 'abcdefgh',
    })
    expect(second.duplicate).toBe(true)
    expect(second.id).toBe(first.id)
    expect(second.receivedAt).toBe(first.receivedAt)
    expect(db.messages.size).toBe(1)
  })

  it('drops serviceId when the reason is not freelance', async () => {
    const db = createMemoryDb()
    await persistContact(db, {
      id: ID,
      request: { ...REQUEST, reason: 'job', serviceId: 'landing-page' },
      idempotencyKey: null,
    })
    expect(db.messages.get(ID)?.service_id).toBeNull()
  })

  it('propagates database failures so the caller can answer 503', async () => {
    const db = createMemoryDb()
    db.setFailure('insert')
    await expect(
      persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null }),
    ).rejects.toMatchObject({ code: 'db_error' })
  })

  it('throws PersistConflictError when a conflicting key has no stored row', async () => {
    const db = createMemoryDb()
    // A fake client that reports "no insert" and "no row" (defensive branch).
    const broken = {
      async query<T>(): Promise<T[]> {
        return []
      },
    }
    await expect(
      persistContact(broken, { id: ID, request: REQUEST, idempotencyKey: 'abcdefgh' }),
    ).rejects.toBeInstanceOf(PersistConflictError)
    expect(db.messages.size).toBe(0)
  })
})

describe('findContactByKey', () => {
  it('returns the stored submission or null', async () => {
    const db = createMemoryDb()
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: 'abcdefgh' })
    const found = await findContactByKey(db, 'abcdefgh')
    expect(found).toMatchObject({ id: ID, duplicate: true })
    expect(await findContactByKey(db, 'zzzzzzzz')).toBeNull()
  })
})

describe('notifications', () => {
  const emailConfig = createTestConfig().email

  it('marks the message as notified on success', async () => {
    const db = createMemoryDb()
    const email = createFakeEmailSender()
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })

    const outcome = await notifyPersistedContact(db, email, {
      submissionId: ID,
      receivedAt: '2026-12-13T18:04:11.512Z',
      message: {
        name: REQUEST.name,
        email: REQUEST.email,
        reason: REQUEST.reason,
        serviceId: REQUEST.serviceId ?? null,
        message: REQUEST.message,
        policyVersion: REQUEST.policyVersion,
      },
      emailConfig,
    })

    expect(outcome).toEqual({ status: 'notified', updateFailed: false })
    expect(db.messages.get(ID)?.notified_at).not.toBeNull()
    expect(db.messages.get(ID)?.notification_attempts).toBe(1)
    expect(email.sent).toHaveLength(1)
  })

  it('records the failure without losing the message', async () => {
    const db = createMemoryDb()
    const email = createFakeEmailSender({ ok: false, errorCode: 'email_timeout' })
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })

    const outcome = await notifyPersistedContact(db, email, {
      submissionId: ID,
      receivedAt: '2026-12-13T18:04:11.512Z',
      message: {
        name: REQUEST.name,
        email: REQUEST.email,
        reason: REQUEST.reason,
        serviceId: null,
        message: REQUEST.message,
        policyVersion: REQUEST.policyVersion,
      },
      emailConfig,
    })

    expect(outcome).toEqual({
      status: 'failed',
      errorCode: 'email_timeout',
      updateFailed: false,
    })
    const row = db.messages.get(ID)
    expect(row).toBeDefined()
    expect(row?.notified_at).toBeNull()
    expect(row?.notification_attempts).toBe(1)
    expect(row?.notification_error_code).toBe('email_timeout')
  })

  it('keeps the message when the attempt cannot be recorded', async () => {
    const db = createMemoryDb()
    const email = createFakeEmailSender()
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })
    db.setFailure('update')

    const outcome = await notifyPersistedContact(db, email, {
      submissionId: ID,
      receivedAt: '2026-12-13T18:04:11.512Z',
      message: {
        name: REQUEST.name,
        email: REQUEST.email,
        reason: REQUEST.reason,
        serviceId: null,
        message: REQUEST.message,
        policyVersion: REQUEST.policyVersion,
      },
      emailConfig,
    })

    expect(outcome.updateFailed).toBe(true)
    expect(db.messages.get(ID)?.notified_at).toBeNull()
  })

  it('skips delivery when no time budget is left', async () => {
    const db = createMemoryDb()
    const email = createFakeEmailSender()
    const outcome = await notifyPersistedContact(
      db,
      email,
      {
        submissionId: ID,
        receivedAt: '2026-12-13T18:04:11.512Z',
        message: {
          name: REQUEST.name,
          email: REQUEST.email,
          reason: REQUEST.reason,
          serviceId: null,
          message: REQUEST.message,
          policyVersion: REQUEST.policyVersion,
        },
        emailConfig,
      },
      { timeoutMs: 0 },
    )
    expect(outcome).toEqual({ status: 'skipped', updateFailed: false })
    expect(email.sent).toHaveLength(0)
  })

  it('builds a sober notification with reply-to and the submission id', () => {
    const message = buildNotification({
      submissionId: ID,
      receivedAt: '2026-12-13T18:04:11.512Z',
      message: {
        name: REQUEST.name,
        email: REQUEST.email,
        reason: 'freelance',
        serviceId: 'landing-page',
        message: REQUEST.message,
        policyVersion: REQUEST.policyVersion,
      },
      emailConfig,
    })
    expect(message.replyTo).toBe(REQUEST.email)
    expect(message.to).toBe(emailConfig.to)
    expect(message.from).toBe(emailConfig.from)
    expect(message.subject).toBe('Nuevo contacto: Proyecto freelance')
    expect(message.text).toContain(ID)
    expect(message.text).toContain('landing-page')
  })
})

describe('purgeExpiredData', () => {
  it('reports the number of deleted rows', async () => {
    const db = createMemoryDb()
    const now = Date.now()
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })
    db.messages.get(ID)!.created_at = new Date(now - 400 * 24 * 60 * 60 * 1000).toISOString()
    db.buckets.set('ip:expired', { windowStart: now, hits: 1, expiresAt: now - 1 })

    const result = await purgeExpiredData(db)
    expect(result).toEqual({ purgedMessages: 1, purgedThrottle: 1 })
    expect(db.messages.size).toBe(0)
  })
})

describe('retryPendingNotifications', () => {
  const emailConfig = createTestConfig().email

  it('retries at most the requested batch size', async () => {
    const db = createMemoryDb()
    for (let index = 0; index < 3; index += 1) {
      await persistContact(db, {
        id: `00000000-0000-4000-8000-00000000000${index}`,
        request: REQUEST,
        idempotencyKey: null,
      })
    }
    const result = await retryPendingNotifications(db, createFakeEmailSender(), emailConfig, {
      limit: 2,
    })
    expect(result).toEqual({ notificationsRetried: 2, notificationsFailed: 0 })
  })

  it('stops when the deadline is exhausted', async () => {
    const db = createMemoryDb()
    await persistContact(db, { id: ID, request: REQUEST, idempotencyKey: null })
    const result = await retryPendingNotifications(db, createFakeEmailSender(), emailConfig, {
      deadline: Date.now() - 1,
    })
    expect(result).toEqual({ notificationsRetried: 0, notificationsFailed: 0 })
    expect(db.messages.get(ID)?.notified_at).toBeNull()
  })
})

describe('toIsoString', () => {
  it('normalizes dates and Postgres timestamps', () => {
    expect(toIsoString('2026-12-13 18:04:11.512+00')).toBe('2026-12-13T18:04:11.512Z')
    expect(toIsoString(new Date('2026-12-13T18:04:11.512Z'))).toBe('2026-12-13T18:04:11.512Z')
    expect(toIsoString('not-a-date')).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(toIsoString(null)).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})
