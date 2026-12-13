/**
 * HTTP primitives of the API: request context, CORS, envelopes, security
 * headers, body reading (16 KB) and content negotiation for the no-JS branch.
 *
 * Web-standard `Request`/`Response` only: no framework, no cookies, no session.
 */
import { randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import type { ApiErrorCode } from '../../shared/contact-contract'
import { CONTACT_LIMITS, ERROR_MESSAGES, fieldErrorMessage } from '../../shared/contact-contract'
import type { ApiFailure, ApiSuccess, FieldIssue } from '../../shared/api-types'
import { ConfigError } from './config'

export const CORS_ALLOWED_HEADERS = 'Content-Type, Idempotency-Key, Accept'
export const CORS_MAX_AGE_SECONDS = 600

export type RequestContext = {
  requestId: string
  route: string
  method: string
  pathname: string
  /** Echoed origin when it belongs to the allow-list, otherwise `null`. */
  allowedOrigin: string | null
  /** True when the request carried an `Origin` that is not allowed. */
  originRejected: boolean
  /** True when the client asked for HTML (no-JS branch). */
  wantsHtml: boolean
  /** Absolute site origin used for `303 Location` in the no-JS branch. */
  redirectBase: string | null
}

export type CorsMethods = string

/** Normalizes an origin to `scheme://host[:port]` (lowercase host). */
export function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

/** A request without `Origin` is allowed (curl, monitors, some browsers). */
export function isOriginAllowed(
  origin: string | null | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (!origin) return true
  const normalized = normalizeOrigin(origin)
  if (!normalized) return false
  return allowedOrigins.includes(normalized)
}

/** Returns the first syntactically valid IP of a comma-separated header value. */
function firstValidIp(raw: string | null): string | null {
  if (!raw) return null
  for (const entry of raw.split(',')) {
    const candidate = entry.trim()
    if (candidate.length > 0 && isIP(candidate) !== 0) return candidate
  }
  return null
}

/**
 * Resolves the client address used for rate-limit buckets.
 *
 * Precedence (documented in `api/README.md`): an edge-provided single address
 * wins over proxy chains, so `X-Real-IP` is trusted first; then the **first
 * valid** entry of `X-Forwarded-For` (the original client, not an interior
 * hop); then the provider-specific single-address headers. Every candidate is
 * validated with `net.isIP`, so a malformed or spoofed value is skipped instead
 * of becoming the bucket key. `unknown` means every unidentifiable client
 * shares one bucket.
 */
export function extractClientIp(headers: Headers): string {
  const candidates = ['x-real-ip', 'x-forwarded-for', 'x-vercel-forwarded-for', 'cf-connecting-ip']
  for (const name of candidates) {
    const resolved = firstValidIp(headers.get(name))
    if (resolved) return resolved
  }
  return 'unknown'
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export type RequestBody =
  { kind: 'json'; payload: unknown } | { kind: 'form'; payload: Record<string, unknown> }

export class HttpError extends Error {
  readonly status: number
  readonly code: ApiErrorCode

  constructor(status: number, code: ApiErrorCode) {
    super(code)
    this.name = 'HttpError'
    this.status = status
    this.code = code
  }
}

function readContentType(headers: Headers): string | null {
  const raw = headers.get('content-type')
  if (!raw) return null
  const [mediaType] = raw.split(';')
  return mediaType?.trim().toLowerCase() ?? null
}

async function readLimitedBody(request: Request, limitBytes: number): Promise<Uint8Array> {
  const declared = request.headers.get('content-length')
  if (declared !== null) {
    const parsed = Number(declared)
    if (Number.isFinite(parsed) && parsed > limitBytes) {
      throw new HttpError(413, 'payload_too_large')
    }
  }

  const body = request.body
  if (!body) return new Uint8Array(0)

  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > limitBytes) {
        void reader.cancel().catch(() => undefined)
        throw new HttpError(413, 'payload_too_large')
      }
      chunks.push(value)
    }
  } finally {
    try {
      reader.releaseLock()
    } catch {
      // The stream may already be cancelled; nothing else to release.
    }
  }

  const buffer = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    buffer.set(chunk, offset)
    offset += chunk.byteLength
  }
  return buffer
}

/**
 * Coercions of the `application/x-www-form-urlencoded` branch (contract §4 note 5):
 * - empty strings are treated as absent (→ `required`),
 * - `consent` accepts `"true" | "on" | "1"`; anything else becomes `false`,
 * - `formElapsedMs` is converted to an integer; non-numeric values are dropped.
 */
export function coerceFormValues(params: URLSearchParams): Record<string, unknown> {
  const values: Record<string, unknown> = {}
  for (const [key, raw] of params) {
    if (raw === '') continue
    if (key === 'consent') {
      values.consent = raw === 'true' || raw === 'on' || raw === '1'
      continue
    }
    if (key === 'formElapsedMs') {
      const parsed = Number(raw)
      if (Number.isFinite(parsed)) values.formElapsedMs = parsed
      continue
    }
    values[key] = raw
  }
  return values
}

/** Reads the body honoring content type, size limit and parse errors. */
export async function readRequestBody(
  request: Request,
  limitBytes: number = CONTACT_LIMITS.bodyBytes,
): Promise<RequestBody> {
  const mediaType = readContentType(request.headers)
  if (mediaType !== 'application/json' && mediaType !== 'application/x-www-form-urlencoded') {
    throw new HttpError(415, 'unsupported_media_type')
  }

  const bytes = await readLimitedBody(request, limitBytes)
  const text = new TextDecoder('utf-8').decode(bytes)

  if (mediaType === 'application/json') {
    if (text.trim().length === 0) throw new HttpError(400, 'malformed_body')
    try {
      return { kind: 'json', payload: JSON.parse(text) as unknown }
    } catch {
      throw new HttpError(400, 'malformed_body')
    }
  }

  const values = coerceFormValues(new URLSearchParams(text))
  return { kind: 'form', payload: values }
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return isPlainObject(value)
}

function encodeHeaderValue(value: string): string {
  // Headers reject control characters; request ids and origins are ASCII, but a
  // defensive strip keeps a malformed header from throwing.
  return value.replace(/[\r\n]+/g, '')
}

export function baseHeaders(context: RequestContext): Headers {
  const headers = new Headers({
    'cache-control': 'no-store',
    'x-request-id': encodeHeaderValue(context.requestId),
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    vary: 'Origin',
  })
  if (context.allowedOrigin) {
    headers.set('access-control-allow-origin', context.allowedOrigin)
  }
  return headers
}

export function jsonResponse(
  context: RequestContext,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Response {
  const headers = baseHeaders(context)
  headers.set('content-type', 'application/json; charset=utf-8')
  for (const [name, value] of Object.entries(extraHeaders)) {
    headers.set(name, encodeHeaderValue(value))
  }
  return new Response(JSON.stringify(body), { status, headers })
}

export function jsonSuccess<T>(context: RequestContext, data: T, status = 200): Response {
  const body: ApiSuccess<T> = { ok: true, data }
  return jsonResponse(context, status, body)
}

export type ErrorOptions = {
  fields?: FieldIssue[]
  retryAfterSeconds?: number
  headers?: Record<string, string>
}

export function buildFailure(
  context: RequestContext,
  code: ApiErrorCode,
  options: ErrorOptions = {},
): ApiFailure {
  const error: ApiFailure['error'] = {
    code,
    message: ERROR_MESSAGES[code],
    requestId: context.requestId,
  }
  if (options.retryAfterSeconds !== undefined) {
    error.retryAfterSeconds = Math.max(1, Math.ceil(options.retryAfterSeconds))
  }
  if (options.fields && options.fields.length > 0) {
    error.fields = options.fields
  }
  return { ok: false, error }
}

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  malformed_body: 400,
  forbidden_origin: 403,
  method_not_allowed: 405,
  not_found: 404,
  payload_too_large: 413,
  unsupported_media_type: 415,
  validation_error: 422,
  consent_required: 422,
  rate_limited: 429,
  internal_error: 500,
  service_unavailable: 503,
  unauthorized: 401,
}

export function statusForErrorCode(code: ApiErrorCode): number {
  return STATUS_BY_CODE[code]
}

export function jsonError(
  context: RequestContext,
  status: number,
  code: ApiErrorCode,
  options: ErrorOptions = {},
): Response {
  const headers: Record<string, string> = { ...(options.headers ?? {}) }
  if (options.retryAfterSeconds !== undefined) {
    headers['retry-after'] = String(Math.max(1, Math.ceil(options.retryAfterSeconds)))
  }
  return jsonResponse(context, status, buildFailure(context, code, options), headers)
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character)
}

/** Minimal HTML document for the no-JS branch. Never echoes submitted values. */
export function htmlErrorResponse(
  context: RequestContext,
  status: number,
  code: ApiErrorCode,
  options: ErrorOptions = {},
): Response {
  const title = ERROR_MESSAGES[code]
  const details = (options.fields ?? []).map((issue) => `<li>${escapeHtml(issue.message)}</li>`)
  let hint = ''
  if (options.retryAfterSeconds !== undefined) {
    const seconds = Math.max(1, Math.ceil(options.retryAfterSeconds))
    hint = `<p>Puedes intentarlo de nuevo en ${seconds} segundos.</p>`
  }
  if (status >= 500) {
    hint += '<p>Si el problema continúa, escríbenos por correo desde la página de contacto.</p>'
  }
  // The API lives on its own origin, so the link must be absolute.
  const backLink = context.redirectBase
    ? `<p><a href="${escapeHtml(context.redirectBase)}/contacto/">Volver al formulario</a></p>`
    : ''

  const html = [
    '<!doctype html>',
    '<html lang="es-CO">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex">',
    `<title>${escapeHtml(title)}</title>`,
    '</head>',
    '<body>',
    '<main>',
    `<h1>${escapeHtml(title)}</h1>`,
    details.length > 0 ? `<ul>${details.join('')}</ul>` : '',
    hint,
    backLink,
    '</main>',
    '</body>',
    '</html>',
  ].join('')

  const headers = baseHeaders(context)
  headers.set('content-type', 'text/html; charset=utf-8')
  if (options.retryAfterSeconds !== undefined) {
    headers.set('retry-after', String(Math.max(1, Math.ceil(options.retryAfterSeconds))))
  }
  return new Response(html, { status, headers })
}

/**
 * Error response honoring the requested representation (contract §8): HTML when
 * the body is urlencoded or `Accept` includes `text/html`, JSON otherwise.
 */
export function errorResponse(
  context: RequestContext,
  status: number,
  code: ApiErrorCode,
  options: ErrorOptions = {},
): Response {
  if (context.wantsHtml) return htmlErrorResponse(context, status, code, options)
  return jsonError(context, status, code, options)
}

export function methodNotAllowedResponse(
  context: RequestContext,
  allowed: readonly string[],
): Response {
  const allow = [...allowed].sort().join(', ')
  return errorResponse(context, 405, 'method_not_allowed', { headers: { allow } })
}

export function preflightResponse(context: RequestContext, corsMethods: CorsMethods): Response {
  const headers = baseHeaders(context)
  headers.set('access-control-allow-methods', corsMethods)
  headers.set('access-control-allow-headers', CORS_ALLOWED_HEADERS)
  headers.set('access-control-max-age', String(CORS_MAX_AGE_SECONDS))
  return new Response(null, { status: 204, headers })
}

/** `303 See Other` for successful no-JS submissions. */
export function redirectResponse(context: RequestContext, location: string): Response {
  const headers = baseHeaders(context)
  headers.set('location', encodeHeaderValue(location))
  return new Response(null, { status: 303, headers })
}

/** Copies status and headers without a body (`HEAD`). */
export function headOf(response: Response): Response {
  return new Response(null, { status: response.status, headers: response.headers })
}

export type ContextOptions = {
  route: string
  allowedOrigins: readonly string[]
  requestId?: string
  corsMethods?: CorsMethods
  redirectBase?: string | null
}

function wantsHtmlRepresentation(request: Request): boolean {
  const acceptsHtml = (request.headers.get('accept') ?? '').toLowerCase().includes('text/html')
  const mediaType = mainMediaType(request.headers.get('content-type'))
  return acceptsHtml || mediaType === 'application/x-www-form-urlencoded'
}

function mainMediaType(raw: string | null): string | null {
  if (!raw) return null
  return raw.split(';')[0]?.trim().toLowerCase() ?? null
}

export function createRequestContext(request: Request, options: ContextOptions): RequestContext {
  const origin = request.headers.get('origin')
  const normalized = normalizeOrigin(origin)
  const allowed = origin ? normalized !== null && options.allowedOrigins.includes(normalized) : true
  const method = (request.method || 'GET').toUpperCase()
  let pathname = '/'
  try {
    pathname = new URL(request.url, 'http://localhost').pathname
  } catch {
    pathname = options.route
  }

  return {
    requestId: options.requestId ?? randomUUID(),
    route: options.route,
    method,
    pathname,
    allowedOrigin: allowed ? normalized : null,
    originRejected: !allowed,
    wantsHtml: wantsHtmlRepresentation(request),
    redirectBase: allowed && normalized ? normalized : (options.redirectBase ?? null),
  }
}

/** Context used when configuration is unavailable (no CORS echo possible). */
export function createFallbackContext(request: Request, route: string): RequestContext {
  const method = (request.method || 'GET').toUpperCase()
  return {
    requestId: randomUUID(),
    route,
    method,
    pathname: route,
    allowedOrigin: null,
    originRejected: false,
    wantsHtml: wantsHtmlRepresentation(request),
    redirectBase: null,
  }
}

/** Maps a bootstrap failure (config, unexpected) to a safe response. */
export function bootstrapFailureResponse(context: RequestContext, error: unknown): Response {
  if (error instanceof ConfigError) {
    return errorResponse(context, 503, 'service_unavailable', { retryAfterSeconds: 60 })
  }
  return errorResponse(context, 500, 'internal_error')
}

/** Builds a `FieldIssue` with the catalog message for its field. */
export function fieldIssue(field: FieldIssue['field'], code: FieldIssue['code']): FieldIssue {
  return { field, code, message: fieldErrorMessage(field, code) }
}
