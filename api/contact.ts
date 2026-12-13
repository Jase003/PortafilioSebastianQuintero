/**
 * `POST /api/contact` and `OPTIONS /api/contact`.
 *
 * Flow: origin → method → body (16 KB, JSON or urlencoded) → antispam →
 * validation (Zod, authority) → rate limit → persistence → notification.
 * The visitor is only confirmed after the row is committed (US-07, RT-11).
 */
import { randomUUID } from 'node:crypto'
import type { ContactField, FieldIssue } from '../shared/api-types'
import {
  CONTACT_FIELDS,
  CONTACT_LIMITS,
  ContactRequestSchema,
  IDEMPOTENCY_KEY_PATTERN,
} from '../shared/contact-contract'
import type { ApiConfig } from './_lib/config'
import { loadConfig } from './_lib/config'
import type { PersistedContact } from './_lib/contact-service'
import {
  findContactByKey,
  notifyPersistedContact,
  PersistConflictError,
  persistContact,
} from './_lib/contact-service'
import type { SqlClient } from './_lib/db'
import { createSqlClient, DEFAULT_DB_TIMEOUT_MS, isDatabaseUnavailable } from './_lib/db'
import type { Deadline } from './_lib/deadline'
import { createDeadline, isDeadlineExceeded } from './_lib/deadline'
import type { EmailSender } from './_lib/email'
import { createEmailSender, EMAIL_TIMEOUT_MS } from './_lib/email'
import type { RequestContext } from './_lib/http'
import {
  bootstrapFailureResponse,
  createFallbackContext,
  createRequestContext,
  errorResponse,
  extractClientIp,
  fieldIssue,
  HttpError,
  isPlainRecord,
  jsonSuccess,
  preflightResponse,
  readRequestBody,
  redirectResponse,
} from './_lib/http'
import type { Logger } from './_lib/log'
import { errorCodeOf, logger } from './_lib/log'
import { createMethodRouter } from './_lib/router'
import { enforceThrottle } from './_lib/throttle'

const ROUTE = '/api/contact'
/** Function budget is 10 s; the handler answers before the platform kills it. */
const TOTAL_BUDGET_MS = 9000

const IDEMPOTENCY_KEY_RE = new RegExp(IDEMPOTENCY_KEY_PATTERN)

export type ContactDeps = {
  config: ApiConfig
  db: SqlClient
  email: EmailSender
  log: Logger
  now: () => Date
  newId: () => string
  newRequestId: () => string
  /** Total request budget; tests shrink it to exercise the deadline. */
  budgetMs: number
}

export function createContactDeps(overrides: Partial<ContactDeps> = {}): ContactDeps {
  const log = overrides.log ?? logger
  const config = overrides.config ?? loadConfig()
  return {
    config,
    db: overrides.db ?? createSqlClient({ databaseUrl: config.databaseUrl }),
    email: overrides.email ?? createEmailSender(config, log),
    log,
    now: overrides.now ?? (() => new Date()),
    newId: overrides.newId ?? (() => randomUUID()),
    newRequestId: overrides.newRequestId ?? (() => randomUUID()),
    budgetMs: overrides.budgetMs ?? TOTAL_BUDGET_MS,
  }
}

function resolveIdempotencyKey(raw: string | null): string | null {
  if (raw === null) return null
  const trimmed = raw.trim()
  if (trimmed.length === 0) return null
  if (!IDEMPOTENCY_KEY_RE.test(trimmed)) throw new HttpError(400, 'malformed_body')
  return trimmed
}

function isAbsent(field: ContactField, value: unknown): boolean {
  if (value === undefined || value === '') return true
  // `serviceId` accepts an explicit null; every other field treats it as absent.
  return value === null && field !== 'serviceId'
}

type ZodIssueLike = {
  code: string
  path: PropertyKey[]
}

/** Maps a Zod issue to the stable `FieldIssue` catalog of the contract. */
function toFieldIssue(issue: ZodIssueLike, payload: Record<string, unknown>): FieldIssue {
  if (issue.code === 'unrecognized_keys') return fieldIssue('body', 'invalid_value')

  const key = issue.path[0]
  const field =
    typeof key === 'string' && (CONTACT_FIELDS as readonly string[]).includes(key)
      ? (key as ContactField)
      : null
  // `website` and `formElapsedMs` are not part of `FieldIssue.field`.
  if (!field) return fieldIssue('body', 'invalid_value')

  const absent = isAbsent(field, payload[field])

  switch (field) {
    case 'name':
      if (absent) return fieldIssue('name', 'required')
      if (issue.code === 'too_small') return fieldIssue('name', 'too_short')
      if (issue.code === 'too_big') return fieldIssue('name', 'too_long')
      if (issue.code === 'invalid_format') return fieldIssue('name', 'invalid_characters')
      return fieldIssue('name', 'invalid_value')
    case 'email':
      if (absent) return fieldIssue('email', 'required')
      if (issue.code === 'too_big') return fieldIssue('email', 'too_long')
      if (issue.code === 'invalid_format') return fieldIssue('email', 'invalid_format')
      return fieldIssue('email', 'invalid_value')
    case 'reason':
      return absent ? fieldIssue('reason', 'required') : fieldIssue('reason', 'invalid_value')
    case 'serviceId':
      if (issue.code === 'too_big') return fieldIssue('serviceId', 'too_long')
      if (issue.code === 'invalid_format' || issue.code === 'invalid_type') {
        return fieldIssue('serviceId', 'invalid_format')
      }
      return fieldIssue('serviceId', 'invalid_value')
    case 'message':
      if (absent) return fieldIssue('message', 'required')
      if (issue.code === 'too_small') return fieldIssue('message', 'too_short')
      if (issue.code === 'too_big') return fieldIssue('message', 'too_long')
      return fieldIssue('message', 'invalid_value')
    case 'consent':
      return fieldIssue('consent', 'consent_required')
    case 'policyVersion':
      if (absent) return fieldIssue('policyVersion', 'required')
      if (issue.code === 'invalid_format' || issue.code === 'invalid_type') {
        return fieldIssue('policyVersion', 'invalid_format')
      }
      return fieldIssue('policyVersion', 'invalid_value')
    default:
      return fieldIssue('body', 'invalid_value')
  }
}

export type ValidationFailure = {
  code: 'validation_error' | 'consent_required'
  fields: FieldIssue[]
}

/** Collapses Zod issues into one issue per field and resolves the top-level code. */
export function toValidationFailure(
  issues: readonly ZodIssueLike[],
  payload: Record<string, unknown>,
): ValidationFailure {
  const seen = new Set<ContactField>()
  const fields: FieldIssue[] = []
  for (const issue of issues) {
    const mapped = toFieldIssue(issue, payload)
    if (seen.has(mapped.field)) continue
    seen.add(mapped.field)
    fields.push(mapped)
  }
  const consentOnly = fields.length > 0 && fields.every((issue) => issue.field === 'consent')
  return { code: consentOnly ? 'consent_required' : 'validation_error', fields }
}

/**
 * The database counts characters (`char_length`), while the shared schema counts
 * UTF-16 code units. A value made of surrogate pairs can pass the schema and
 * still violate a `CHECK` of `contact_messages`, so the lower bounds are
 * re-validated with code points before persisting.
 */
function contentLengthIssues(input: { name: string; message: string }): FieldIssue[] {
  const issues: FieldIssue[] = []
  if (Array.from(input.name).length < CONTACT_LIMITS.name.min) {
    issues.push(fieldIssue('name', 'too_short'))
  }
  if (Array.from(input.message).length < CONTACT_LIMITS.message.min) {
    issues.push(fieldIssue('message', 'too_short'))
  }
  return issues
}

function successPayload(persisted: PersistedContact): {
  submissionId: string
  receivedAt: string
  duplicate: boolean
} {
  return {
    submissionId: persisted.id,
    receivedAt: persisted.receivedAt,
    duplicate: persisted.duplicate,
  }
}

function acceptedResponse(
  context: RequestContext,
  data: { submissionId: string; receivedAt: string; duplicate: boolean },
): Response {
  if (context.wantsHtml) {
    const base = context.redirectBase
    if (!base) return errorResponse(context, 500, 'internal_error')
    return redirectResponse(context, `${base}/contacto/gracias/`)
  }
  return jsonSuccess(context, data)
}

async function submitContact(
  request: Request,
  context: RequestContext,
  deps: ContactDeps,
  deadline: Deadline,
): Promise<Response> {
  let idempotencyKey: string | null
  let payload: unknown
  try {
    const body = await readRequestBody(request)
    idempotencyKey = resolveIdempotencyKey(request.headers.get('idempotency-key'))
    payload = body.payload
  } catch (error) {
    if (error instanceof HttpError) {
      return errorResponse(context, error.status, error.code)
    }
    throw error
  }

  // Reading the body is I/O too: never start a dependency with a spent budget.
  deadline.assertAlive()

  if (!isPlainRecord(payload)) {
    return errorResponse(context, 422, 'validation_error', {
      fields: [fieldIssue('body', 'invalid_value')],
    })
  }

  // Antispam: silent discard before validation so bots cannot learn the rules.
  const honeypot = payload.website
  if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
    deps.log.info('contact.discarded', {
      requestId: context.requestId,
      route: ROUTE,
      outcome: 'honeypot',
    })
    return acceptedResponse(context, {
      submissionId: deps.newId(),
      receivedAt: deps.now().toISOString(),
      duplicate: false,
    })
  }
  const elapsed = payload.formElapsedMs
  if (typeof elapsed === 'number' && elapsed < CONTACT_LIMITS.minFormElapsedMs) {
    deps.log.info('contact.discarded', {
      requestId: context.requestId,
      route: ROUTE,
      outcome: 'elapsed',
    })
    return acceptedResponse(context, {
      submissionId: deps.newId(),
      receivedAt: deps.now().toISOString(),
      duplicate: false,
    })
  }

  const parsed = ContactRequestSchema.safeParse(payload)
  if (!parsed.success) {
    const failure = toValidationFailure(parsed.error.issues, payload)
    deps.log.info('contact.rejected', {
      requestId: context.requestId,
      route: ROUTE,
      outcome: 'validation',
      field: failure.fields[0]?.field,
    })
    return errorResponse(context, 422, failure.code, { fields: failure.fields })
  }
  const input = parsed.data

  const lengthIssues = contentLengthIssues(input)
  if (lengthIssues.length > 0) {
    deps.log.info('contact.rejected', {
      requestId: context.requestId,
      route: ROUTE,
      outcome: 'length',
      field: lengthIssues[0]?.field,
    })
    return errorResponse(context, 422, 'validation_error', { fields: lengthIssues })
  }

  // Optional authority check: the accepted privacy version must be the one the
  // site is publishing (`POLICY_VERSION`). Without the variable the format-only
  // rule of the contract applies.
  const expectedPolicyVersion = deps.config.policyVersion
  if (expectedPolicyVersion !== null && input.policyVersion !== expectedPolicyVersion) {
    deps.log.info('contact.rejected', {
      requestId: context.requestId,
      route: ROUTE,
      outcome: 'policy_version',
      field: 'policyVersion',
    })
    return errorResponse(context, 422, 'validation_error', {
      fields: [fieldIssue('policyVersion', 'invalid_value')],
    })
  }

  // Idempotent retry: answer the stored submission without spending quota.
  if (idempotencyKey !== null) {
    try {
      const existing = await findContactByKey(
        deps.db,
        idempotencyKey,
        deadline.budgetFor(DEFAULT_DB_TIMEOUT_MS),
      )
      if (existing) {
        deps.log.info('contact.duplicate', {
          requestId: context.requestId,
          route: ROUTE,
          duplicate: true,
        })
        return acceptedResponse(context, successPayload(existing))
      }
    } catch (error) {
      if (isDatabaseUnavailable(error)) {
        deps.log.error('contact.lookup_failed', {
          requestId: context.requestId,
          route: ROUTE,
          errorCode: errorCodeOf(error),
        })
        return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
      }
      throw error
    }
  }

  try {
    deadline.assertAlive()
    const decision = await enforceThrottle(
      deps.db,
      {
        ip: extractClientIp(request.headers),
        email: input.email,
        pepper: deps.config.ipHashPepper,
      },
      deadline.budgetFor(DEFAULT_DB_TIMEOUT_MS),
    )
    if (!decision.allowed) {
      deps.log.warn('throttle.rejected', {
        requestId: context.requestId,
        route: ROUTE,
        bucket: decision.bucket,
        retryAfterSeconds: decision.retryAfterSeconds,
      })
      return errorResponse(context, 429, 'rate_limited', {
        retryAfterSeconds: decision.retryAfterSeconds,
      })
    }
  } catch (error) {
    // A spent budget is not a throttle failure: it must abort the request.
    if (isDeadlineExceeded(error)) throw error
    // Controlled fail-open: the message is more valuable than the counter.
    deps.log.warn('throttle.error', {
      requestId: context.requestId,
      route: ROUTE,
      errorCode: errorCodeOf(error),
    })
  }

  let persisted: PersistedContact
  try {
    deadline.assertAlive()
    persisted = await persistContact(
      deps.db,
      {
        id: deps.newId(),
        request: input,
        idempotencyKey,
      },
      deadline.budgetFor(DEFAULT_DB_TIMEOUT_MS),
    )
  } catch (error) {
    if (error instanceof PersistConflictError || isDatabaseUnavailable(error)) {
      deps.log.error('contact.persist_failed', {
        requestId: context.requestId,
        route: ROUTE,
        errorCode: errorCodeOf(error),
      })
      return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
    }
    throw error
  }

  if (persisted.duplicate) {
    deps.log.info('contact.duplicate', {
      requestId: context.requestId,
      route: ROUTE,
      duplicate: true,
    })
  } else {
    // The message is committed: a spent budget only skips the notification
    // (the cron retries it), it never turns a stored submission into an error.
    const remaining = deadline.remainingMs()
    try {
      if (remaining > 0) {
        const outcome = await notifyPersistedContact(
          deps.db,
          deps.email,
          {
            submissionId: persisted.id,
            receivedAt: persisted.receivedAt,
            message: {
              name: input.name,
              email: input.email,
              reason: input.reason,
              serviceId: input.reason === 'freelance' ? (input.serviceId ?? null) : null,
              message: input.message,
              policyVersion: input.policyVersion,
            },
            emailConfig: deps.config.email,
          },
          {
            timeoutMs: Math.min(EMAIL_TIMEOUT_MS, remaining),
            remainingMs: () => deadline.remainingMs(),
          },
        )

        if (outcome.status === 'failed') {
          deps.log.warn('notification.failed', {
            requestId: context.requestId,
            route: ROUTE,
            errorCode: outcome.errorCode,
          })
        }
        if (outcome.updateFailed) {
          deps.log.error('notification.record_failed', {
            requestId: context.requestId,
            route: ROUTE,
            errorCode: 'notification_update_failed',
          })
        }
      }
    } catch (error) {
      // The message is already committed: a notification bug must not turn a
      // successful submission into a 500 for the visitor (ADR-011).
      deps.log.error('notification.failed', {
        requestId: context.requestId,
        route: ROUTE,
        errorCode: errorCodeOf(error),
      })
    }
  }

  return acceptedResponse(context, successPayload(persisted))
}

export async function handleContact(request: Request, deps: ContactDeps): Promise<Response> {
  const startedAt = Date.now()
  const deadline = createDeadline(deps.budgetMs)
  const context = createRequestContext(request, {
    route: ROUTE,
    allowedOrigins: deps.config.allowedOrigins,
    requestId: deps.newRequestId(),
    redirectBase: deps.config.allowedOrigins[0] ?? null,
  })

  const router = createMethodRouter({
    methods: {
      POST: (req, ctx) => submitContact(req, ctx, deps, deadline),
      OPTIONS: (_req, ctx) => preflightResponse(ctx, 'POST, OPTIONS'),
    },
  })

  let response: Response
  try {
    response = context.originRejected
      ? errorResponse(context, 403, 'forbidden_origin')
      : await router.handle(request, context)
  } catch (error) {
    if (isDeadlineExceeded(error)) {
      deps.log.warn('request.deadline_exceeded', {
        requestId: context.requestId,
        route: ROUTE,
        method: context.method,
        status: 503,
        errorCode: 'deadline_exceeded',
      })
      response = errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
    } else {
      deps.log.error('request.failed', {
        requestId: context.requestId,
        route: ROUTE,
        method: context.method,
        errorCode: errorCodeOf(error),
      })
      response = errorResponse(context, 500, 'internal_error')
    }
  }

  deps.log.info('request.completed', {
    requestId: context.requestId,
    route: ROUTE,
    method: context.method,
    status: response.status,
    durationMs: Date.now() - startedAt,
  })
  return response
}

/** Handler exported to Vercel Functions. */
export function createContactHandler(overrides: Partial<ContactDeps> = {}) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handleContact(request, createContactDeps(overrides))
    } catch (error) {
      const context = createFallbackContext(request, ROUTE)
      logger.error('request.bootstrap_failed', {
        requestId: context.requestId,
        route: ROUTE,
        errorCode: errorCodeOf(error),
      })
      return bootstrapFailureResponse(context, error)
    }
  }
}

export default createContactHandler()
