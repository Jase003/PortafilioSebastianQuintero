/**
 * Migration runner (`npm run db:migrate`).
 *
 * Applies the SQL files of `db/migrations` in filename order, each one inside a
 * transaction, and records the version in `schema_migrations`. Idempotent: a
 * file already recorded is skipped, and a failed migration leaves no trace.
 *
 * The database URL is read from `DATABASE_URL` and never printed.
 *
 * Usage:
 *   tsx scripts/migrate.ts            apply pending migrations
 *   tsx scripts/migrate.ts --status   list applied and pending versions
 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { neon } from '@neondatabase/serverless'

const MIGRATIONS_DIR = fileURLToPath(new URL('../db/migrations', import.meta.url))
const MIGRATIONS_TABLE_DDL = `
create table if not exists schema_migrations (
  version     varchar(40) primary key,
  applied_at  timestamptz not null default now()
)
`

export type Migration = {
  version: string
  fileName: string
  sql: string
}

/** Removes connection strings and tokens from third-party error messages. */
export function sanitizeMessage(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'unknown error'
  return raw
    .replace(/postgres(?:ql)?:\/\/\S+/gi, '[redacted-connection-string]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/\s+/g, ' ')
    .slice(0, 300)
}

/**
 * Splits a SQL file into statements, ignoring semicolons inside strings,
 * identifiers, line comments and block comments.
 */
export function splitStatements(sql: string): string[] {
  const statements: string[] = []
  let current = ''
  let index = 0
  let state: 'plain' | 'single' | 'double' | 'line-comment' | 'block-comment' | 'dollar' = 'plain'
  let dollarTag = ''

  while (index < sql.length) {
    const char = sql[index] as string
    const next = sql[index + 1]

    if (state === 'line-comment') {
      current += char
      if (char === '\n') state = 'plain'
      index += 1
      continue
    }

    if (state === 'block-comment') {
      current += char
      if (char === '*' && next === '/') {
        current += '/'
        index += 2
        state = 'plain'
        continue
      }
      index += 1
      continue
    }

    if (state === 'single') {
      current += char
      if (char === "'" && next === "'") {
        current += "'"
        index += 2
        continue
      }
      if (char === "'") state = 'plain'
      index += 1
      continue
    }

    if (state === 'double') {
      current += char
      if (char === '"') state = 'plain'
      index += 1
      continue
    }

    if (state === 'dollar') {
      if (sql.startsWith(dollarTag, index)) {
        current += dollarTag
        index += dollarTag.length
        state = 'plain'
        continue
      }
      current += char
      index += 1
      continue
    }

    // state === 'plain'
    if (char === '-' && next === '-') {
      state = 'line-comment'
      current += '--'
      index += 2
      continue
    }
    if (char === '/' && next === '*') {
      state = 'block-comment'
      current += '/*'
      index += 2
      continue
    }
    if (char === "'") {
      state = 'single'
      current += char
      index += 1
      continue
    }
    if (char === '"') {
      state = 'double'
      current += char
      index += 1
      continue
    }
    if (char === '$') {
      const tagMatch = /^\$[A-Za-z0-9_]*\$/.exec(sql.slice(index))
      if (tagMatch) {
        dollarTag = tagMatch[0]
        current += dollarTag
        index += dollarTag.length
        state = 'dollar'
        continue
      }
    }
    if (char === ';') {
      const statement = current.trim()
      if (statement.length > 0) statements.push(statement)
      current = ''
      index += 1
      continue
    }

    current += char
    index += 1
  }

  const tail = current.trim()
  if (tail.length > 0 && hasSql(tail)) statements.push(tail)
  return statements
}

/** True when a chunk contains only whitespace and/or SQL comments. */
function hasSql(chunk: string): boolean {
  return (
    chunk
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/--[^\n]*/g, ' ')
      .trim().length > 0
  )
}

const MIGRATION_FILE = /^(\d{4}_[a-z0-9_]+)\.sql$/

export async function loadMigrations(directory: string = MIGRATIONS_DIR): Promise<Migration[]> {
  const entries = await readdir(directory)
  const files = entries.filter((entry) => MIGRATION_FILE.test(entry)).sort()
  const migrations: Migration[] = []
  for (const fileName of files) {
    const match = MIGRATION_FILE.exec(fileName)
    if (!match) continue
    const sql = await readFile(join(directory, fileName), 'utf8')
    migrations.push({ version: match[1] as string, fileName, sql })
  }
  return migrations
}

type SqlRunner = {
  query: (text: string, params?: unknown[]) => Promise<unknown[]>
  transaction: (queries: unknown[]) => Promise<unknown[]>
}
async function appliedVersions(sql: SqlRunner): Promise<Set<string>> {
  const rows = (await sql.query('select version from schema_migrations order by version')) as {
    version: string
  }[]
  return new Set(rows.map((row) => row.version))
}

async function applyMigration(sql: SqlRunner, migration: Migration): Promise<void> {
  const statements = splitStatements(migration.sql)
  const queries = statements.map((statement) => sql.query(statement))
  queries.push(
    sql.query('insert into schema_migrations (version) values ($1)', [migration.version]),
  )
  await sql.transaction(queries)
}

type NeonLike = SqlRunner

function connect(databaseUrl: string): NeonLike {
  const neonSql = neon(databaseUrl)
  // The HTTP driver returns rows as objects; `transaction` accepts an array of
  // pending queries and runs them atomically.
  const runTransaction = neonSql.transaction as unknown as (
    queries: unknown[],
  ) => Promise<unknown[]>
  return {
    query: (text, params) => neonSql.query(text, params) as Promise<unknown[]>,
    transaction: (queries) => runTransaction(queries),
  }
}

async function main(): Promise<void> {
  const statusOnly = process.argv.includes('--status')
  const databaseUrl = process.env.DATABASE_URL?.trim()

  if (!databaseUrl) {
    console.error(
      'DATABASE_URL is not set. Export it in the shell (or in .env for local use) before running migrations.',
    )
    process.exitCode = 1
    return
  }

  const sql = connect(databaseUrl)

  try {
    await sql.query(MIGRATIONS_TABLE_DDL)
    const applied = await appliedVersions(sql)
    const migrations = await loadMigrations()
    const pending = migrations.filter((migration) => !applied.has(migration.version))

    if (statusOnly) {
      console.log(`Applied: ${applied.size === 0 ? '(none)' : [...applied].sort().join(', ')}`)
      console.log(
        `Pending: ${pending.length === 0 ? '(none)' : pending.map((m) => m.version).join(', ')}`,
      )
      return
    }

    if (pending.length === 0) {
      console.log('Nothing to apply. Database is up to date.')
      return
    }

    for (const migration of pending) {
      console.log(`Applying ${migration.fileName}...`)
      await applyMigration(sql, migration)
      console.log(`Applied ${migration.fileName}`)
    }
    console.log(`Done. ${pending.length} migration(s) applied.`)
  } catch (error) {
    console.error(`Migration failed: ${sanitizeMessage(error)}`)
    process.exitCode = 1
  }
}

const invokedDirectly =
  process.argv[1]?.replace(/\\/g, '/').endsWith('/scripts/migrate.ts') ?? false
if (invokedDirectly) {
  void main()
}

export { main }
