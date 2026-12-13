/**
 * Rate limit buckets: hashing, window semantics and ordering.
 */
import { describe, expect, it } from 'vitest'
import {
  emailBucketKey,
  enforceHealthThrottle,
  enforceThrottle,
  HEALTH_THROTTLE_LIMITS,
  healthBucketKey,
  hitBucket,
  ipBucketKey,
  THROTTLE_LIMITS,
} from './throttle'
import { createClock, createMemoryDb } from './testing'

const PEPPER = 'test-pepper'

describe('bucket keys', () => {
  it('uses the documented prefixes and 32 hex characters', () => {
    const ipKey = ipBucketKey('190.0.0.1', PEPPER)
    expect(ipKey).toMatch(/^ip:[0-9a-f]{32}$/)

    const emailKey = emailBucketKey('  Maria@Example.com ')
    expect(emailKey).toMatch(/^email:[0-9a-f]{32}$/)
  })

  it('normalizes the email before hashing', () => {
    expect(emailBucketKey('Maria@Example.com')).toBe(emailBucketKey('  maria@example.com '))
  })

  it('depends on the pepper for IP buckets', () => {
    expect(ipBucketKey('190.0.0.1', 'pepper-a')).not.toBe(ipBucketKey('190.0.0.1', 'pepper-b'))
  })

  it('does not expose the raw address', () => {
    expect(ipBucketKey('190.0.0.1', PEPPER)).not.toContain('190.0.0.1')
    expect(emailBucketKey('maria@example.com')).not.toContain('maria')
  })
})

describe('sliding window', () => {
  it('counts hits within the window and resets after it', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })

    let hit = await hitBucket(db, 'ip:test', 60)
    expect(hit.hits).toBe(1)
    expect(hit.retryAfterSeconds).toBe(60)

    clock.advance(10_000)
    hit = await hitBucket(db, 'ip:test', 60)
    expect(hit.hits).toBe(2)
    expect(hit.retryAfterSeconds).toBe(50)

    clock.advance(60_000)
    hit = await hitBucket(db, 'ip:test', 60)
    expect(hit.hits).toBe(1)
  })

  it('never returns a retry delay below 1 second', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })
    await hitBucket(db, 'ip:test', 60)
    clock.advance(59_900)
    const hit = await hitBucket(db, 'ip:test', 60)
    expect(hit.retryAfterSeconds).toBeGreaterThanOrEqual(1)
  })

  it('caps hits at the CHECK constraint limit', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })
    for (let index = 0; index < 1001; index += 1) {
      await hitBucket(db, 'ip:test', 3600)
    }
    expect(db.buckets.get('ip:test')?.hits).toBe(1000)
  })
})

describe('enforceThrottle', () => {
  it('allows the first submission and rejects a fast repeat', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })
    const subject = { ip: '190.0.0.1', email: 'maria@example.com', pepper: PEPPER }

    expect(await enforceThrottle(db, subject)).toEqual({ allowed: true })

    const second = await enforceThrottle(db, subject)
    expect(second.allowed).toBe(false)
    if (!second.allowed) {
      expect(second.bucket).toBe('gap')
      expect(second.retryAfterSeconds).toBeLessThanOrEqual(60)
    }
  })

  it('enforces 5 submissions per 10 minutes per IP', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })

    for (let index = 0; index < 5; index += 1) {
      const decision = await enforceThrottle(db, {
        ip: '190.0.0.1',
        email: `visitor${index}@example.com`,
        pepper: PEPPER,
      })
      expect(decision.allowed).toBe(true)
      clock.advance(61_000)
    }

    const rejected = await enforceThrottle(db, {
      ip: '190.0.0.1',
      email: 'visitor5@example.com',
      pepper: PEPPER,
    })
    expect(rejected.allowed).toBe(false)
    if (!rejected.allowed) expect(rejected.bucket).toBe('ip')
  })

  it('enforces 3 submissions per hour per email', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })

    for (let index = 0; index < 3; index += 1) {
      const decision = await enforceThrottle(db, {
        ip: `10.0.0.${index}`,
        email: 'maria@example.com',
        pepper: PEPPER,
      })
      expect(decision.allowed).toBe(true)
      clock.advance(61_000)
    }

    const rejected = await enforceThrottle(db, {
      ip: '10.0.0.99',
      email: 'maria@example.com',
      pepper: PEPPER,
    })
    expect(rejected.allowed).toBe(false)
    if (!rejected.allowed) {
      expect(rejected.bucket).toBe('email')
      expect(rejected.retryAfterSeconds).toBeGreaterThan(0)
    }
  })

  it('does not spend the email bucket when the IP bucket rejects', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })

    for (let index = 0; index < 6; index += 1) {
      await enforceThrottle(db, {
        ip: '190.0.0.1',
        email: `visitor${index}@example.com`,
        pepper: PEPPER,
      })
      clock.advance(61_000)
    }
    const emailBuckets = [...db.buckets.keys()].filter((key) => key.startsWith('email:'))
    // 6 submissions reached the email bucket check only while the IP allowed them.
    expect(emailBuckets).toHaveLength(5)
  })

  it('uses the documented limits', () => {
    expect(THROTTLE_LIMITS).toEqual({
      gap: { windowSeconds: 60, maxHits: 1 },
      ip: { windowSeconds: 600, maxHits: 5 },
      email: { windowSeconds: 3600, maxHits: 3 },
    })
  })
})

describe('health bucket', () => {
  it('uses its own namespace and never exposes the address', () => {
    const key = healthBucketKey('190.0.0.1', PEPPER)
    expect(key).toMatch(/^health:ip:[0-9a-f]{32}$/)
    expect(key).not.toContain('190.0.0.1')
    expect(key).not.toBe(ipBucketKey('190.0.0.1', PEPPER))
  })

  it('uses a relaxed limit so external monitors are never cut', () => {
    expect(HEALTH_THROTTLE_LIMITS).toEqual({ windowSeconds: 60, maxHits: 60 })
  })

  it('allows 60 checks per minute and rejects the next one', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })
    const subject = { ip: '190.0.0.1', pepper: PEPPER }

    for (let index = 0; index < 60; index += 1) {
      expect(await enforceHealthThrottle(db, subject)).toEqual({ allowed: true })
    }

    const rejected = await enforceHealthThrottle(db, subject)
    expect(rejected.allowed).toBe(false)
    if (!rejected.allowed) {
      expect(rejected.retryAfterSeconds).toBeGreaterThanOrEqual(1)
      expect(rejected.retryAfterSeconds).toBeLessThanOrEqual(60)
    }

    clock.advance(61_000)
    expect(await enforceHealthThrottle(db, subject)).toEqual({ allowed: true })
  })

  it('does not consume the form quota', async () => {
    const clock = createClock(0)
    const db = createMemoryDb({ now: clock.now })
    for (let index = 0; index < 60; index += 1) {
      await enforceHealthThrottle(db, { ip: '190.0.0.1', pepper: PEPPER })
    }
    expect(db.buckets.has(ipBucketKey('190.0.0.1', PEPPER))).toBe(false)
    expect(
      await enforceThrottle(db, { ip: '190.0.0.1', email: 'maria@example.com', pepper: PEPPER }),
    ).toEqual({ allowed: true })
  })
})
