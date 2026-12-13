/**
 * Runtime configuration of the API.
 *
 * This is the only module allowed to read `process.env`. Values are never
 * logged or returned: errors list variable *names* only (ADR-010).
 *
 * Required: `DATABASE_URL`, `IP_HASH_PEPPER`, `ALLOWED_ORIGINS`.
 * Optional: `CRON_SECRET`, `EMAIL_DRIVER`, `RESEND_API_KEY`,
 * `CONTACT_FROM_EMAIL`, `CONTACT_FROM_NAME`, `CONTACT_TO_EMAIL`, `APP_VERSION`,
 * `POLICY_VERSION`.
 */
import { POLICY_VERSION_PATTERN } from '../../shared/contact-contract'

export type EmailDriver = 'resend' | 'log'

export type EmailConfig = {
  driver: EmailDriver
  apiKey: string | null
  from: string | null
  fromName: string | null
  to: string | null
}

export type ApiConfig = {
  databaseUrl: string
  allowedOrigins: readonly string[]
  ipHashPepper: string
  cronSecret: string | null
  email: EmailConfig
  appVersion: string
  /** Accepted privacy policy version; `null` disables the comparison. */
  policyVersion: string | null
}

export class ConfigError extends Error {
  readonly variables: readonly string[]

  constructor(variables: readonly string[]) {
    super(`Missing required configuration: ${variables.join(', ')}`)
    this.name = 'ConfigError'
    this.variables = variables
  }
}

function required(env: NodeJS.ProcessEnv, name: string): string | null {
  const value = env[name]
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function parseOrigins(raw: string | undefined): string[] {
  if (!raw) return []
  const origins: string[] = []
  for (const entry of raw.split(',')) {
    const candidate = entry.trim()
    if (candidate.length === 0) continue
    try {
      const url = new URL(candidate)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue
      origins.push(url.origin)
    } catch {
      // Invalid entries are ignored on purpose: the API must never fail open
      // with a wildcard because one value is malformed.
    }
  }
  return origins
}

function parseEmailDriver(raw: string | undefined): EmailDriver {
  return raw?.trim().toLowerCase() === 'resend' ? 'resend' : 'log'
}

const POLICY_VERSION_RE = new RegExp(POLICY_VERSION_PATTERN)

/**
 * Reads the optional policy version. A malformed value fails the boot instead
 * of silently disabling the comparison: the check is a privacy control and a
 * typo must surface in the healthcheck, not vanish (ADR-010).
 */
function parsePolicyVersion(env: NodeJS.ProcessEnv): string | null {
  const value = required(env, 'POLICY_VERSION')
  if (!value) return null
  if (!POLICY_VERSION_RE.test(value)) throw new ConfigError(['POLICY_VERSION'])
  return value
}

/**
 * Reads and validates the environment. Throws `ConfigError` (names only) so the
 * caller can answer 503 without leaking configuration.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const databaseUrl = required(env, 'DATABASE_URL')
  const ipHashPepper = required(env, 'IP_HASH_PEPPER')
  const allowedOrigins = parseOrigins(env.ALLOWED_ORIGINS)

  const missing: string[] = []
  if (!databaseUrl) missing.push('DATABASE_URL')
  if (!ipHashPepper) missing.push('IP_HASH_PEPPER')
  if (allowedOrigins.length === 0) missing.push('ALLOWED_ORIGINS')
  if (missing.length > 0) throw new ConfigError(missing)

  const policyVersion = parsePolicyVersion(env)

  return {
    // Non-null assertions are safe: both were validated above.
    databaseUrl: databaseUrl as string,
    ipHashPepper: ipHashPepper as string,
    allowedOrigins,
    cronSecret: required(env, 'CRON_SECRET'),
    email: {
      driver: parseEmailDriver(env.EMAIL_DRIVER),
      apiKey: required(env, 'RESEND_API_KEY'),
      from: required(env, 'CONTACT_FROM_EMAIL'),
      fromName: required(env, 'CONTACT_FROM_NAME'),
      to: required(env, 'CONTACT_TO_EMAIL'),
    },
    appVersion: required(env, 'APP_VERSION') ?? '0.0.0',
    policyVersion,
  }
}
