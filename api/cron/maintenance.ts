/**
 * `GET /api/cron/maintenance` — retention purge and notification retries.
 *
 * Protected with `Authorization: Bearer [CRON_SECRET]` (Vercel Cron). The
 * response only reports counters: no message content, no identifiers.
 */
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import type { MaintenanceData } from '../../shared/api-types'
import type { ApiConfig } from '../_lib/config'
import { loadConfig } from '../_lib/config'
import { purgeExpiredData, retryPendingNotifications } from '../_lib/contact-service'
import type { SqlClient } from '../_lib/db'
import { createSqlClient, DEFAULT_DB_TIMEOUT_MS, isDatabaseUnavailable } from '../_lib/db'
import type { Deadline } from '../_lib/deadline'
import { createDeadline, isDeadlineExceeded } from '../_lib/deadline'
import type { EmailSender } from '../_lib/email'
import { createEmailSender, EMAIL_TIMEOUT_MS } from '../_lib/email'
import type { RequestContext } from '../_lib/http'
import {
  bootstrapFailureResponse,
  createFallbackContext,
  createRequestContext,
  errorResponse,
  jsonSuccess,
} from '../_lib/http'
import type { Logger } from '../_lib/log'
import { errorCodeOf, logger } from '../_lib/log'
import { createMethodRouter } from '../_lib/router'

const ROUTE = '/api/cron/maintenance'
const TOTAL_BUDGET_MS = 8000

export type MaintenanceDeps = {
  config: ApiConfig
  db: SqlClient
  email: EmailSender
  log: Logger
  newRequestId: () => string
  /** Total request budget; tests shrink it to exercise the deadline. */
  budgetMs: number
}

export function createMaintenanceDeps(overrides: Partial<MaintenanceDeps> = {}): MaintenanceDeps {
  const log = overrides.log ?? logger
  const config = overrides.config ?? loadConfig()
  return {
    config,
    db: overrides.db ?? createSqlClient({ databaseUrl: config.databaseUrl }),
    email: overrides.email ?? createEmailSender(config, log),
    log,
    newRequestId: overrides.newRequestId ?? (() => randomUUID()),
    budgetMs: overrides.budgetMs ?? TOTAL_BUDGET_MS,
  }
}

/** Constant-time comparison over fixed-length digests. */
export function secretMatches(provided: string, expected: string): boolean {
  const providedDigest = createHash('sha256').update(provided, 'utf8').digest()
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest()
  return timingSafeEqual(providedDigest, expectedDigest)
}

export function readBearerToken(headers: Headers): string | null {
  const raw = headers.get('authorization')
  if (!raw) return null
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim())
  return match?.[1]?.trim() ?? null
}

async function maintenanceResponse(
  context: RequestContext,
  deps: MaintenanceDeps,
  deadline: Deadline,
  token: string | null,
): Promise<Response> {
  const expectedSecret = deps.config.cronSecret
  if (!expectedSecret) {
    deps.log.error('cron.misconfigured', {
      requestId: context.requestId,
      route: ROUTE,
      errorCode: 'cron_secret_missing',
    })
    return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 300 })
  }

  if (!token || !secretMatches(token, expectedSecret)) {
    deps.log.warn('cron.unauthorized', {
      requestId: context.requestId,
      route: ROUTE,
      status: 401,
    })
    return errorResponse(context, 401, 'unauthorized')
  }

  try {
    deadline.assertAlive()
    const purge = await purgeExpiredData(deps.db, {
      deadline: deadline.expiresAt,
      timeoutMs: DEFAULT_DB_TIMEOUT_MS,
    })
    const retries = await retryPendingNotifications(deps.db, deps.email, deps.config.email, {
      deadline: deadline.expiresAt,
      timeoutMs: EMAIL_TIMEOUT_MS,
      dbTimeoutMs: DEFAULT_DB_TIMEOUT_MS,
    })

    const data: MaintenanceData = {
      purgedMessages: purge.purgedMessages,
      purgedThrottle: purge.purgedThrottle,
      notificationsRetried: retries.notificationsRetried,
      notificationsFailed: retries.notificationsFailed,
    }

    deps.log.info('cron.completed', {
      requestId: context.requestId,
      route: ROUTE,
      purgedMessages: data.purgedMessages,
      purgedThrottle: data.purgedThrottle,
      notificationsRetried: data.notificationsRetried,
      notificationsFailed: data.notificationsFailed,
    })

    return jsonSuccess(context, data)
  } catch (error) {
    if (isDeadlineExceeded(error)) {
      deps.log.warn('request.deadline_exceeded', {
        requestId: context.requestId,
        route: ROUTE,
        status: 503,
        errorCode: 'deadline_exceeded',
      })
      return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
    }
    if (isDatabaseUnavailable(error)) {
      deps.log.error('cron.failed', {
        requestId: context.requestId,
        route: ROUTE,
        errorCode: errorCodeOf(error),
      })
      return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
    }
    throw error
  }
}

export async function handleMaintenance(
  request: Request,
  deps: MaintenanceDeps,
): Promise<Response> {
  const startedAt = Date.now()
  const deadline = createDeadline(deps.budgetMs)
  const context = createRequestContext(request, {
    route: ROUTE,
    allowedOrigins: deps.config.allowedOrigins,
    requestId: deps.newRequestId(),
  })

  const router = createMethodRouter({
    methods: {
      GET: (req, ctx) => maintenanceResponse(ctx, deps, deadline, readBearerToken(req.headers)),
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

export function createMaintenanceHandler(overrides: Partial<MaintenanceDeps> = {}) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handleMaintenance(request, createMaintenanceDeps(overrides))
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

export default createMaintenanceHandler()
