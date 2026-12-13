/**
 * Structured logging with an allow-list.
 *
 * Only the fields declared in `ALLOWED_LOG_FIELDS` reach the sink. Anything else
 * (`name`, `email`, `message`, IP, user-agent, headers, errors) is dropped, so a
 * caller cannot leak personal data by accident (contract §3.3, NFR-05).
 */

export type LogLevel = 'info' | 'warn' | 'error'

export const ALLOWED_LOG_FIELDS = [
  'requestId',
  'route',
  'method',
  'status',
  'durationMs',
  'errorCode',
  'outcome',
  'field',
  'bucket',
  'retryAfterSeconds',
  'duplicate',
  'purgedMessages',
  'purgedThrottle',
  'notificationsRetried',
  'notificationsFailed',
  'attempts',
  'driver',
  'version',
] as const

export type LogFieldName = (typeof ALLOWED_LOG_FIELDS)[number]
export type LogFieldValue = string | number | boolean | null
export type LogFields = Partial<Record<LogFieldName, LogFieldValue>>

export type LogEntry = {
  ts: string
  level: LogLevel
  event: string
} & LogFields

export type LogSink = (entry: LogEntry) => void

export type Logger = {
  info(event: string, fields?: LogFields): void
  warn(event: string, fields?: LogFields): void
  error(event: string, fields?: LogFields): void
}

const ALLOWED_SET: ReadonlySet<string> = new Set(ALLOWED_LOG_FIELDS)
const EMAIL_LIKE = /[^\s@]+@[^\s@]+/
const MAX_VALUE_LENGTH = 120

/** Last-resort guard: never let an unexpected value carry an address. */
function sanitizeValue(value: unknown): LogFieldValue | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'boolean' || value === null) return value
  if (typeof value !== 'string') return undefined
  const trimmed = value.slice(0, MAX_VALUE_LENGTH)
  return EMAIL_LIKE.test(trimmed) ? '[redacted]' : trimmed
}

function pickFields(fields: LogFields | undefined): LogFields {
  const picked: Record<string, LogFieldValue> = {}
  if (!fields) return picked as LogFields
  for (const [key, value] of Object.entries(fields)) {
    if (!ALLOWED_SET.has(key)) continue
    const safe = sanitizeValue(value)
    if (safe !== undefined) picked[key] = safe
  }
  return picked as LogFields
}

const defaultSink: LogSink = (entry) => {
  // Vercel captures stdout. One JSON object per line, no PII by construction.
  console.log(JSON.stringify(entry))
}

/**
 * Creates a logger. Tests inject a sink to assert the allow-list; production
 * uses stdout.
 */
export function createLogger(
  sink: LogSink = defaultSink,
  clock: () => Date = () => new Date(),
): Logger {
  const emit = (level: LogLevel, event: string, fields?: LogFields): void => {
    try {
      sink({ ts: clock().toISOString(), level, event, ...pickFields(fields) })
    } catch {
      // Logging must never break a request.
    }
  }

  return {
    info: (event, fields) => emit('info', event, fields),
    warn: (event, fields) => emit('warn', event, fields),
    error: (event, fields) => emit('error', event, fields),
  }
}

/** Shared production logger. */
export const logger: Logger = createLogger()

const SAFE_CODE = /^[a-z0-9_]{1,40}$/

/**
 * Maps an unknown thrown value to an internal code suitable for logs.
 * Never returns the error message (it could echo input data).
 */
export function errorCodeOf(error: unknown, fallback = 'internal_error'): string {
  if (typeof error === 'object' && error !== null) {
    const candidate = (error as { code?: unknown }).code
    if (typeof candidate === 'string' && SAFE_CODE.test(candidate)) return candidate
    const name = (error as { name?: unknown }).name
    if (typeof name === 'string' && SAFE_CODE.test(name)) return name
  }
  return fallback
}
