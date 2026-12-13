/**
 * `GET|HEAD /api/health` — operations endpoint.
 *
 * Reports booleans only: database reachability (`SELECT 1`, 2 s timeout) and
 * whether email delivery is configured. Never exposes configuration values.
 */
import { randomUUID } from 'node:crypto'
import type { ApiConfig } from './_lib/config'
import { loadConfig } from './_lib/config'
import type { SqlClient } from './_lib/db'
import { createSqlClient } from './_lib/db'
import type { Deadline } from './_lib/deadline'
import { createDeadline, isDeadlineExceeded } from './_lib/deadline'
import type { HealthData } from '../shared/api-types'
import type { RequestContext } from './_lib/http'
import {
  bootstrapFailureResponse,
  createFallbackContext,
  createRequestContext,
  errorResponse,
  extractClientIp,
  headOf,
  jsonSuccess,
  preflightResponse,
} from './_lib/http'
import { isEmailConfigured } from './_lib/email'
import type { Logger } from './_lib/log'
import { errorCodeOf, logger } from './_lib/log'
import { createMethodRouter } from './_lib/router'
import { enforceHealthThrottle } from './_lib/throttle'

const ROUTE = '/api/health'
/** Function budget is 10 s but a monitor needs an answer in two. */
const HEALTH_BUDGET_MS = 2000
const DB_CHECK_TIMEOUT_MS = 1500
/** The counter is best-effort; it must not eat the ping's budget. */
const HEALTH_THROTTLE_TIMEOUT_MS = 500

export type HealthDeps = {
  config: ApiConfig
  db: SqlClient
  log: Logger
  now: () => Date
  newRequestId: () => string
  /** Total request budget; tests shrink it to exercise the deadline. */
  budgetMs: number
}

export function createHealthDeps(overrides: Partial<HealthDeps> = {}): HealthDeps {
  const config = overrides.config ?? loadConfig()
  return {
    config,
    db: overrides.db ?? createSqlClient({ databaseUrl: config.databaseUrl }),
    log: overrides.log ?? logger,
    now: overrides.now ?? (() => new Date()),
    newRequestId: overrides.newRequestId ?? (() => randomUUID()),
    budgetMs: overrides.budgetMs ?? HEALTH_BUDGET_MS,
  }
}

async function checkDatabase(db: SqlClient, deadline: Deadline): Promise<boolean> {
  try {
    await db.query('select 1 as ok', [], deadline.budgetFor(DB_CHECK_TIMEOUT_MS))
    return true
  } catch {
    // Includes a spent budget: an unreachable database is the same 503.
    return false
  }
}

/**
 * Rate limit for the operations endpoint (60 checks/minute per IP). A monitor
 * polling every 3–5 minutes uses a negligible fraction of the quota, while a
 * flood cannot turn the healthcheck into a free database probe. A counter
 * failure fails open: it must not mask the database state.
 */
async function limitHealthRequest(
  context: RequestContext,
  headers: Headers,
  deps: HealthDeps,
  deadline: Deadline,
): Promise<Response | null> {
  try {
    const decision = await enforceHealthThrottle(
      deps.db,
      { ip: extractClientIp(headers), pepper: deps.config.ipHashPepper },
      deadline.budgetFor(HEALTH_THROTTLE_TIMEOUT_MS),
    )
    if (decision.allowed) return null

    deps.log.warn('throttle.rejected', {
      requestId: context.requestId,
      route: ROUTE,
      status: 429,
      retryAfterSeconds: decision.retryAfterSeconds,
    })
    return errorResponse(context, 429, 'rate_limited', {
      retryAfterSeconds: decision.retryAfterSeconds,
    })
  } catch (error) {
    if (isDeadlineExceeded(error)) throw error
    deps.log.warn('throttle.error', {
      requestId: context.requestId,
      route: ROUTE,
      errorCode: errorCodeOf(error),
    })
    return null
  }
}

async function healthResponse(
  context: RequestContext,
  headers: Headers,
  deps: HealthDeps,
  deadline: Deadline,
): Promise<Response> {
  const limited = await limitHealthRequest(context, headers, deps, deadline)
  if (limited) return context.method === 'HEAD' ? headOf(limited) : limited

  const dbUp = await checkDatabase(deps.db, deadline)
  const email = isEmailConfigured(deps.config) ? 'configured' : 'missing'

  if (!dbUp) {
    deps.log.warn('health.degraded', {
      requestId: context.requestId,
      route: ROUTE,
      status: 503,
      errorCode: 'db_unavailable',
    })
    const failure = errorResponse(context, 503, 'service_unavailable', {
      retryAfterSeconds: 60,
    })
    return context.method === 'HEAD' ? headOf(failure) : failure
  }

  const data: HealthData = {
    status: email === 'configured' ? 'ok' : 'degraded',
    db: 'up',
    email,
    version: deps.config.appVersion,
    checkedAt: deps.now().toISOString(),
  }
  const response = jsonSuccess(context, data)
  return context.method === 'HEAD' ? headOf(response) : response
}

export async function handleHealth(request: Request, deps: HealthDeps): Promise<Response> {
  const startedAt = Date.now()
  const deadline = createDeadline(deps.budgetMs)
  const context = createRequestContext(request, {
    route: ROUTE,
    allowedOrigins: deps.config.allowedOrigins,
    requestId: deps.newRequestId(),
  })

  const router = createMethodRouter({
    methods: {
      GET: (req, ctx) => healthResponse(ctx, req.headers, deps, deadline),
      HEAD: (req, ctx) => healthResponse(ctx, req.headers, deps, deadline),
      OPTIONS: (_req, ctx) => preflightResponse(ctx, 'GET, HEAD, OPTIONS'),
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

export function createHealthHandler(overrides: Partial<HealthDeps> = {}) {
  return async (request: Request): Promise<Response> => {
    try {
      return await handleHealth(request, createHealthDeps(overrides))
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

export default createHealthHandler()
