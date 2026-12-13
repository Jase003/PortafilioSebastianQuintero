/**
 * PostgreSQL client (Neon HTTP driver).
 *
 * One logical connection per invocation, no persistent pool. Every query is
 * parameterized, aborts after a timeout and reports a sanitized error code so
 * handlers can answer `503` instead of leaking driver details.
 */
import { neon } from '@neondatabase/serverless'

export const DEFAULT_DB_TIMEOUT_MS = 5000

export type QueryParams = readonly unknown[]

export type SqlClient = {
  /** Returns the rows of a parameterized statement. */
  query<T = Record<string, unknown>>(
    text: string,
    params?: QueryParams,
    timeoutMs?: number,
  ): Promise<T[]>
}

/** Database unreachable / timed out / rejected the statement. */
export class DatabaseUnavailableError extends Error {
  readonly code: string

  constructor(code: 'db_timeout' | 'db_error' = 'db_error') {
    super('Database unavailable')
    this.name = 'DatabaseUnavailableError'
    this.code = code
  }
}

export function isDatabaseUnavailable(error: unknown): boolean {
  return error instanceof DatabaseUnavailableError
}

export type SqlClientOptions = {
  databaseUrl: string
  defaultTimeoutMs?: number
}

export function createSqlClient(options: SqlClientOptions): SqlClient {
  const defaultTimeoutMs = options.defaultTimeoutMs ?? DEFAULT_DB_TIMEOUT_MS
  // The Neon driver is HTTP-based: creating it is cheap and stateless.
  const sql = neon(options.databaseUrl)

  return {
    async query<T>(text: string, params: QueryParams = [], timeoutMs?: number): Promise<T[]> {
      const controller = new AbortController()
      const timeout = Math.max(1, timeoutMs ?? defaultTimeoutMs)
      const timer = setTimeout(() => controller.abort(), timeout)
      try {
        const rows = await sql.query(text, params as unknown[], {
          fetchOptions: { signal: controller.signal },
        })
        return rows as unknown as T[]
      } catch {
        // The driver error may include the connection string; never propagate it.
        throw new DatabaseUnavailableError(controller.signal.aborted ? 'db_timeout' : 'db_error')
      } finally {
        clearTimeout(timer)
      }
    },
  }
}
