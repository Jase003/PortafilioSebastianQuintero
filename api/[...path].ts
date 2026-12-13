/**
 * `api/[...path].ts` — Vercel catch-all for unknown `/api/*` routes.
 *
 * The platform would answer a bare 404 without the documented envelope. This
 * handler keeps the contract: `404 not_found` inside `ApiFailure`, with the
 * usual security headers, `Vary: Origin` and the CORS echo when the origin is
 * allowed. No route, method or query is echoed back and nothing is logged about
 * the requested path.
 */
import { randomUUID } from 'node:crypto'
import type { ApiConfig } from './_lib/config'
import { loadConfig } from './_lib/config'
import { createRequestContext, errorResponse, headOf } from './_lib/http'
import type { Logger } from './_lib/log'
import { logger } from './_lib/log'

const ROUTE = '/api/*'

export type NotFoundDeps = {
  /** `null` when the environment is incomplete: the envelope still applies. */
  config: ApiConfig | null
  log: Logger
  newRequestId: () => string
}

export function createNotFoundDeps(overrides: Partial<NotFoundDeps> = {}): NotFoundDeps {
  let config: ApiConfig | null = overrides.config ?? null
  if (overrides.config === undefined) {
    try {
      config = loadConfig()
    } catch {
      // A missing configuration must not turn an unknown route into a 500.
      config = null
    }
  }
  return {
    config,
    log: overrides.log ?? logger,
    newRequestId: overrides.newRequestId ?? (() => randomUUID()),
  }
}

export async function handleNotFound(
  request: Request,
  deps: NotFoundDeps = createNotFoundDeps(),
): Promise<Response> {
  const context = createRequestContext(request, {
    route: ROUTE,
    allowedOrigins: deps.config?.allowedOrigins ?? [],
    requestId: deps.newRequestId(),
  })

  // Without configuration no origin allow-list exists, so CORS cannot be
  // echoed; the request is still a plain 404 (a 403 would leak nothing extra).
  const response =
    deps.config !== null && context.originRejected
      ? errorResponse(context, 403, 'forbidden_origin')
      : errorResponse(context, 404, 'not_found')

  deps.log.info('request.completed', {
    requestId: context.requestId,
    route: ROUTE,
    method: context.method,
    status: response.status,
  })

  return context.method === 'HEAD' ? headOf(response) : response
}

/** Handler exported to Vercel Functions (catch-all segment). */
export function createNotFoundHandler(overrides: Partial<NotFoundDeps> = {}) {
  return async (request: Request): Promise<Response> =>
    handleNotFound(request, createNotFoundDeps(overrides))
}

export default createNotFoundHandler()
