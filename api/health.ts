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
import type { HealthData } from '../shared/api-types'
import type { RequestContext } from './_lib/http'
import {
  bootstrapFailureResponse,
  createFallbackContext,
  createRequestContext,
  errorResponse,
  headOf,
  jsonSuccess,
  preflightResponse,
} from './_lib/http'
import { isEmailConfigured } from './_lib/email'
import type { Logger } from './_lib/log'
import { errorCodeOf, logger } from './_lib/log'
import { createMethodRouter } from './_lib/router'

const ROUTE = '/api/health'
const DB_CHECK_TIMEOUT_MS = 2000

export type HealthDeps = {
  config: ApiConfig
  db: SqlClient
  log: Logger
  now: () => Date
  newRequestId: () => string
}

export function createHealthDeps(overrides: Partial<HealthDeps> = {}): HealthDeps {
  const config = overrides.config ?? loadConfig()
  return {
    config,
    db: overrides.db ?? createSqlClient({ databaseUrl: config.databaseUrl }),
    log: overrides.log ?? logger,
    now: overrides.now ?? (() => new Date()),
    newRequestId: overrides.newRequestId ?? (() => randomUUID()),
  }
}

async function checkDatabase(db: SqlClient): Promise<boolean> {
  try {
    await db.query('select 1 as ok', [], DB_CHECK_TIMEOUT_MS)
    return true
  } catch {
    return false
  }
}

async function healthResponse(context: RequestContext, deps: HealthDeps): Promise<Response> {
  const dbUp = await checkDatabase(deps.db)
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
  const context = createRequestContext(request, {
    route: ROUTE,
    allowedOrigins: deps.config.allowedOrigins,
    requestId: deps.newRequestId(),
  })

  const router = createMethodRouter({
    methods: {
      GET: (_req, ctx) => healthResponse(ctx, deps),
      HEAD: (_req, ctx) => healthResponse(ctx, deps),
      OPTIONS: (_req, ctx) => preflightResponse(ctx, 'GET, HEAD, OPTIONS'),
    },
  })

  let response: Response
  try {
    response = context.originRejected
      ? errorResponse(context, 403, 'forbidden_origin')
      : await router.handle(request, context)
  } catch (error) {
    deps.log.error('request.failed', {
      requestId: context.requestId,
      route: ROUTE,
      method: context.method,
      errorCode: errorCodeOf(error),
    })
    response = errorResponse(context, 500, 'internal_error')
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
