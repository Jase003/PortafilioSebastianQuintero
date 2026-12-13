/**
 * Sliding-window rate limit backed by `contact_throttle` (ADR-006).
 *
 * Serverless functions share no memory, so the counter lives in the database:
 * one atomic UPSERT per bucket. Buckets are hashed (HMAC for IP, SHA-256 for
 * email) and expire within an hour, so the table cannot rebuild identities.
 *
 * Every bucket uses the same `window_start` rule; the "minimum interval between
 * submissions" is expressed as a third bucket with a 60 s window and a limit
 * of one, which avoids adding columns to the normative schema.
 */
import { createHash, createHmac } from 'node:crypto'
import type { SqlClient } from './db'

export const THROTTLE_LIMITS = {
  /** Minimum time between two submissions from the same IP. */
  gap: { windowSeconds: 60, maxHits: 1 },
  /** 5 submissions per 10 minutes per IP. */
  ip: { windowSeconds: 600, maxHits: 5 },
  /** 3 submissions per hour per email. */
  email: { windowSeconds: 3600, maxHits: 3 },
} as const

export type ThrottleBucket = keyof typeof THROTTLE_LIMITS

export type ThrottleDecision =
  { allowed: true } | { allowed: false; bucket: ThrottleBucket; retryAfterSeconds: number }

const HASH_HEX_LENGTH = 32

/** `ip:<hmac-sha256(ip + pepper)[0:32]>` — not dictionary-attackable without the pepper. */
export function ipBucketKey(ip: string, pepper: string): string {
  const digest = createHmac('sha256', pepper).update(ip, 'utf8').digest('hex')
  return `ip:${digest.slice(0, HASH_HEX_LENGTH)}`
}

/** `email:<sha256(normalized email)[0:32]>`. */
export function emailBucketKey(email: string): string {
  const normalized = email.trim().toLowerCase()
  const digest = createHash('sha256').update(normalized, 'utf8').digest('hex')
  return `email:${digest.slice(0, HASH_HEX_LENGTH)}`
}

function gapBucketKey(ip: string, pepper: string): string {
  const digest = createHmac('sha256', pepper).update(`gap:${ip}`, 'utf8').digest('hex')
  return `ip:gap:${digest.slice(0, HASH_HEX_LENGTH)}`
}

const UPSERT_SQL = `
insert into contact_throttle (bucket_key, window_start, hits, expires_at)
values ($1, now(), 1, now() + interval '1 hour')
on conflict (bucket_key) do update
  set hits = case
        when contact_throttle.window_start < now() - make_interval(secs => $2::double precision)
          then 1
        else least(contact_throttle.hits::int + 1, 1000)
      end,
      window_start = case
        when contact_throttle.window_start < now() - make_interval(secs => $2::double precision)
          then now()
        else contact_throttle.window_start
      end,
      expires_at = greatest(contact_throttle.expires_at, now() + interval '1 hour')
returning hits,
          window_start,
          expires_at,
          greatest(
            1,
            ceil(
              extract(
                epoch from (
                  window_start + make_interval(secs => $2::double precision) - now()
                )
              )
            )
          )::int as retry_after_seconds
`

export type BucketHit = {
  hits: number
  retryAfterSeconds: number
}

type UpsertRow = {
  hits: number | string
  retry_after_seconds: number | string
}

/** Atomically spends one hit of a bucket and returns the resulting state. */
export async function hitBucket(
  db: SqlClient,
  bucketKey: string,
  windowSeconds: number,
): Promise<BucketHit> {
  const rows = await db.query<UpsertRow>(UPSERT_SQL, [bucketKey, windowSeconds])
  const row = rows[0]
  if (!row) throw new Error('throttle_upsert_returned_no_rows')
  return {
    hits: Number(row.hits),
    retryAfterSeconds: Number(row.retry_after_seconds),
  }
}

async function checkBucket(
  db: SqlClient,
  bucket: ThrottleBucket,
  key: string,
): Promise<ThrottleDecision> {
  const limits = THROTTLE_LIMITS[bucket]
  const hit = await hitBucket(db, key, limits.windowSeconds)
  if (hit.hits > limits.maxHits) {
    return {
      allowed: false,
      bucket,
      retryAfterSeconds: Math.max(1, Math.ceil(hit.retryAfterSeconds)),
    }
  }
  return { allowed: true }
}

export type ThrottleSubject = {
  ip: string
  email: string
  pepper: string
}

/**
 * Applies the three buckets in order (gap → ip → email) and stops at the first
 * rejection, so a rejected request does not spend the next bucket's quota.
 * Throws only on database failures; the caller decides the fail-open policy.
 */
export async function enforceThrottle(
  db: SqlClient,
  subject: ThrottleSubject,
): Promise<ThrottleDecision> {
  const gap = await checkBucket(db, 'gap', gapBucketKey(subject.ip, subject.pepper))
  if (!gap.allowed) return gap

  const ip = await checkBucket(db, 'ip', ipBucketKey(subject.ip, subject.pepper))
  if (!ip.allowed) return ip

  return checkBucket(db, 'email', emailBucketKey(subject.email))
}
