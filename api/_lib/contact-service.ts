/**
 * Contact domain service.
 *
 * Persistence first, notification afterwards: the visitor gets a confirmation
 * only after the `COMMIT`, and a failing email never loses the message
 * (ADR-011, US-07). Idempotency is delegated to the partial unique index
 * `contact_messages_idempotency_key_uq`.
 */
import type { ContactRequest } from '../../shared/contact-contract'
import type { EmailConfig } from './config'
import type { SqlClient } from './db'
import { DEFAULT_DB_TIMEOUT_MS } from './db'
import type { EmailMessage, EmailSender } from './email'

export const PURGE_RETENTION_INTERVAL = '12 months'
export const SUPPRESSED_RETENTION_INTERVAL = '30 days'
export const RETRY_BATCH_LIMIT = 20

export type PersistedContact = {
  id: string
  /** ISO 8601 UTC, from the database clock (never from the client). */
  receivedAt: string
  duplicate: boolean
}

export type PersistContactInput = {
  id: string
  request: ContactRequest
  idempotencyKey: string | null
}

export class PersistConflictError extends Error {
  readonly code = 'persist_conflict'

  constructor() {
    super('Idempotency conflict without a stored row')
    this.name = 'PersistConflictError'
  }
}

const INSERT_WITH_KEY_SQL = `
insert into contact_messages (
  id, name, email, reason, service_id, message,
  consent_at, consent_version, idempotency_key
)
values ($1, $2, $3, $4, $5, $6, now(), $7, $8)
on conflict (idempotency_key) where idempotency_key is not null do nothing
returning id, created_at
`

const INSERT_WITHOUT_KEY_SQL = `
insert into contact_messages (
  id, name, email, reason, service_id, message,
  consent_at, consent_version, idempotency_key
)
values ($1, $2, $3, $4, $5, $6, now(), $7, null)
returning id, created_at
`

const SELECT_BY_KEY_SQL = `
select id, created_at
from contact_messages
where idempotency_key = $1
limit 1
`

const MARK_NOTIFIED_SQL = `
update contact_messages
set notified_at = now(),
    notification_attempts = least(notification_attempts::int + 1, 5),
    notification_error_code = null
where id = $1
returning id
`

const MARK_NOTIFICATION_FAILED_SQL = `
update contact_messages
set notification_attempts = least(notification_attempts::int + 1, 5),
    notification_error_code = $2
where id = $1
returning id
`

const PURGE_MESSAGES_SQL = `
delete from contact_messages
where created_at < now() - interval '12 months'
   or (deleted_at is not null and deleted_at < now() - interval '30 days')
returning 1 as purged
`

const PURGE_THROTTLE_SQL = `
delete from contact_throttle
where expires_at < now()
returning 1 as purged
`

const PENDING_NOTIFICATIONS_SQL = `
select id, name, email, reason, service_id, message, consent_version, created_at, notification_attempts
from contact_messages
where notified_at is null
  and deleted_at is null
  and notification_attempts < 5
order by created_at
limit $1
`

type MessageRow = {
  id: string
  created_at: string | Date
}

export function toIsoString(value: string | Date | null | undefined): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string') {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
  }
  return new Date().toISOString()
}

/**
 * Looks up a previously stored submission by `Idempotency-Key`.
 * Used before spending rate-limit quota, so a client retry is answered with
 * `200 duplicate: true` instead of `429` (contract §7.1).
 */
export async function findContactByKey(
  db: SqlClient,
  idempotencyKey: string,
  timeoutMs?: number,
): Promise<PersistedContact | null> {
  const rows = await db.query<MessageRow>(SELECT_BY_KEY_SQL, [idempotencyKey], timeoutMs)
  const row = rows[0]
  if (!row) return null
  return { id: row.id, receivedAt: toIsoString(row.created_at), duplicate: true }
}

/**
 * Inserts the message. On an idempotency conflict it returns the row already
 * stored (`duplicate: true`) instead of inserting or notifying again.
 */
export async function persistContact(
  db: SqlClient,
  input: PersistContactInput,
  timeoutMs?: number,
): Promise<PersistedContact> {
  const { request, idempotencyKey } = input
  // `serviceId` only applies to freelance requests; otherwise it is ignored.
  const serviceId = request.reason === 'freelance' ? (request.serviceId ?? null) : null
  const baseParams: unknown[] = [
    input.id,
    request.name,
    request.email,
    request.reason,
    serviceId,
    request.message,
    request.policyVersion,
  ]

  if (idempotencyKey === null) {
    const rows = await db.query<MessageRow>(INSERT_WITHOUT_KEY_SQL, baseParams, timeoutMs)
    const row = rows[0]
    if (!row) throw new PersistConflictError()
    return { id: row.id, receivedAt: toIsoString(row.created_at), duplicate: false }
  }

  const inserted = await db.query<MessageRow>(
    INSERT_WITH_KEY_SQL,
    [...baseParams, idempotencyKey],
    timeoutMs,
  )
  const insertedRow = inserted[0]
  if (insertedRow) {
    return { id: insertedRow.id, receivedAt: toIsoString(insertedRow.created_at), duplicate: false }
  }

  const existing = await db.query<MessageRow>(SELECT_BY_KEY_SQL, [idempotencyKey], timeoutMs)
  const existingRow = existing[0]
  if (!existingRow) throw new PersistConflictError()
  return {
    id: existingRow.id,
    receivedAt: toIsoString(existingRow.created_at),
    duplicate: true,
  }
}

const REASON_LABELS: Record<ContactRequest['reason'], string> = {
  job: 'Oportunidad de empleo',
  freelance: 'Proyecto freelance',
  other: 'Otro motivo',
}

export type NotificationContext = {
  submissionId: string
  receivedAt: string
  /** Only the fields the notification needs; no consent flag required. */
  message: NotificationMessageInput
  emailConfig: EmailConfig
}

export type NotificationMessageInput = {
  name: string
  email: string
  reason: ContactRequest['reason']
  serviceId: string | null
  message: string
  policyVersion: string
}

/** Builds the notification delivered to the portfolio owner (PII stays in the email). */
export function buildNotification(context: NotificationContext): EmailMessage {
  const { message: input, emailConfig } = context
  const serviceLine =
    input.reason === 'freelance' && input.serviceId
      ? `Servicio de interés: ${input.serviceId}`
      : null
  const lines = [
    `Recibiste un nuevo mensaje desde el formulario de contacto.`,
    '',
    `Nombre: ${input.name}`,
    `Correo: ${input.email}`,
    `Motivo: ${REASON_LABELS[input.reason]}`,
    serviceLine,
    '',
    input.message,
    '',
    `Identificador: ${context.submissionId}`,
    `Recibido: ${context.receivedAt}`,
    `Versión de la política aceptada: ${input.policyVersion}`,
  ].filter((line): line is string => line !== null)

  return {
    to: emailConfig.to ?? '',
    from: emailConfig.from ?? '',
    fromName: emailConfig.fromName,
    replyTo: input.email,
    subject: `Nuevo contacto: ${REASON_LABELS[input.reason]}`,
    text: lines.join('\n'),
  }
}

export type NotificationOutcome = {
  status: 'notified' | 'failed' | 'skipped'
  errorCode?: string
  updateFailed: boolean
}

export type NotificationOptions = {
  /** Timeout for the email delivery call. */
  timeoutMs?: number
  /** Remaining request budget; caps the bookkeeping query after delivery. */
  remainingMs?: () => number
}

/** Caps a query timeout to the time left, never below 1 ms. */
function capTimeout(limitMs: number, remainingMs: number | undefined): number {
  if (remainingMs === undefined) return limitMs
  return Math.max(1, Math.floor(Math.min(limitMs, remainingMs)))
}

/**
 * Sends the notification and records the attempt. A failure keeps the message
 * stored with `notified_at = NULL` so the cron can retry it.
 */
export async function notifyPersistedContact(
  db: SqlClient,
  email: EmailSender,
  context: NotificationContext,
  options: NotificationOptions = {},
): Promise<NotificationOutcome> {
  if (options.timeoutMs !== undefined && options.timeoutMs <= 0) {
    return { status: 'skipped', updateFailed: false }
  }

  const message = buildNotification(context)
  const result = await email.send(message, options.timeoutMs)

  const dbTimeoutMs = (): number => capTimeout(DEFAULT_DB_TIMEOUT_MS, options.remainingMs?.())

  if (result.ok) {
    try {
      await db.query(MARK_NOTIFIED_SQL, [context.submissionId], dbTimeoutMs())
      return { status: 'notified', updateFailed: false }
    } catch {
      return { status: 'notified', updateFailed: true }
    }
  }

  try {
    await db.query(
      MARK_NOTIFICATION_FAILED_SQL,
      [context.submissionId, result.errorCode],
      dbTimeoutMs(),
    )
    return { status: 'failed', errorCode: result.errorCode, updateFailed: false }
  } catch {
    return { status: 'failed', errorCode: result.errorCode, updateFailed: true }
  }
}

export type PurgeResult = {
  purgedMessages: number
  purgedThrottle: number
}

/** Physical deletion per retention policy (12 months, 30 days, expired buckets). */
export async function purgeExpiredData(
  db: SqlClient,
  options: { deadline?: number; timeoutMs?: number } = {},
): Promise<PurgeResult> {
  const limitMs = options.timeoutMs ?? DEFAULT_DB_TIMEOUT_MS
  const remaining = (): number | undefined =>
    options.deadline === undefined ? undefined : options.deadline - Date.now()

  const messages = await db.query(PURGE_MESSAGES_SQL, [], capTimeout(limitMs, remaining()))
  const throttle = await db.query(PURGE_THROTTLE_SQL, [], capTimeout(limitMs, remaining()))
  return { purgedMessages: messages.length, purgedThrottle: throttle.length }
}

export type PendingNotificationRow = {
  id: string
  name: string
  email: string
  reason: ContactRequest['reason']
  service_id: string | null
  message: string
  consent_version: string
  created_at: string | Date
  notification_attempts: number | string
}

export type RetryResult = {
  notificationsRetried: number
  notificationsFailed: number
}

/**
 * Cron backstop: retries pending notifications in small batches. Rows that keep
 * failing stay below `notification_attempts <= 5` and are visible to the owner.
 */
export async function retryPendingNotifications(
  db: SqlClient,
  email: EmailSender,
  emailConfig: EmailConfig,
  options: { limit?: number; timeoutMs?: number; deadline?: number; dbTimeoutMs?: number } = {},
): Promise<RetryResult> {
  const limitMs = options.dbTimeoutMs ?? DEFAULT_DB_TIMEOUT_MS
  const remaining = (): number | undefined =>
    options.deadline === undefined ? undefined : options.deadline - Date.now()

  // No time left before the batch: rows stay pending for the next run, which
  // keeps the cron answer a partial success instead of a misleading 503.
  const initialRemaining = remaining()
  if (initialRemaining !== undefined && initialRemaining <= 0) {
    return { notificationsRetried: 0, notificationsFailed: 0 }
  }

  const rows = await db.query<PendingNotificationRow>(
    PENDING_NOTIFICATIONS_SQL,
    [options.limit ?? RETRY_BATCH_LIMIT],
    capTimeout(limitMs, initialRemaining),
  )

  let notificationsRetried = 0
  let notificationsFailed = 0

  for (const row of rows) {
    // Keep the whole function inside its budget: unattempted rows stay pending
    // for the next run instead of being counted as failures.
    const left = remaining()
    if (left !== undefined && left <= 0) break
    const timeoutMs =
      left === undefined ? options.timeoutMs : Math.min(options.timeoutMs ?? 5000, left)

    const receivedAt = toIsoString(row.created_at)
    const outcome = await notifyPersistedContact(
      db,
      email,
      {
        submissionId: row.id,
        receivedAt,
        message: {
          name: row.name,
          email: row.email,
          reason: row.reason,
          serviceId: row.service_id ?? null,
          message: row.message,
          policyVersion: row.consent_version,
        },
        emailConfig,
      },
      { timeoutMs, remainingMs: () => remaining() ?? Number.POSITIVE_INFINITY },
    )

    if (outcome.status === 'notified') notificationsRetried += 1
    else notificationsFailed += 1
  }

  return { notificationsRetried, notificationsFailed }
}
