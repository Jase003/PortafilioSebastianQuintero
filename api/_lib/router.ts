/**
 * Minimal method router (no HTTP framework).
 *
 * Responsibilities: resolve `method → handler`, answer `405` with `Allow` for
 * anything else. OPTIONS and origin policy stay in each route, because the
 * allowed methods differ per route and are part of the contract.
 */
import type { RequestContext } from './http'
import { methodNotAllowedResponse } from './http'

export type RouteHandler = (
  request: Request,
  context: RequestContext,
) => Promise<Response> | Response

export type MethodTable = Readonly<Record<string, RouteHandler>>

export type MethodRouterOptions = {
  methods: MethodTable
  /** Custom `405` builder; defaults to the contract catalog response. */
  onMethodNotAllowed?: (context: RequestContext, allowed: readonly string[]) => Response
}

export type MethodRouter = {
  readonly allowedMethods: readonly string[]
  handle(request: Request, context: RequestContext): Promise<Response>
}

export function createMethodRouter(options: MethodRouterOptions): MethodRouter {
  const entries = Object.entries(options.methods).map(
    ([method, handler]) => [method.toUpperCase(), handler] as const,
  )
  const table = new Map<string, RouteHandler>(entries)
  const allowed = entries.map(([method]) => method).sort()

  return {
    allowedMethods: allowed,
    async handle(request, context) {
      const method = (request.method || 'GET').toUpperCase()
      const handler = table.get(method)
      if (!handler) {
        const build = options.onMethodNotAllowed ?? methodNotAllowedResponse
        return build(context, allowed)
      }
      return handler(request, context)
    },
  }
}
