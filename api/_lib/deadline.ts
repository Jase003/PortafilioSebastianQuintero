/**
 * Per-request time budget.
 *
 * The platform kills a function at `maxDuration` (10 s) with no response. Every
 * handler therefore carries a deadline slightly below that limit, caps each
 * dependency call to the time left and asserts the budget before awaiting, so
 * a slow dependency produces a controlled `503 service_unavailable` instead of
 * a truncated request (contract §3.3 and §7.2).
 */

export const DEADLINE_EXCEEDED_CODE = 'deadline_exceeded'

/** Thrown when a stage starts with no time left in the request budget. */
export class DeadlineExceededError extends Error {
  readonly code = DEADLINE_EXCEEDED_CODE

  constructor() {
    super('Request deadline exceeded')
    this.name = 'DeadlineExceededError'
  }
}

export function isDeadlineExceeded(error: unknown): boolean {
  return error instanceof DeadlineExceededError
}

export type Deadline = {
  /** Configured budget in milliseconds (never exceeds the function limit). */
  readonly budgetMs: number
  /** Absolute epoch in milliseconds at which the budget is exhausted. */
  readonly expiresAt: number
  /** Milliseconds left, clamped to zero. */
  remainingMs(): number
  /** Throws `DeadlineExceededError` when no time is left. */
  assertAlive(): void
  /**
   * Timeout for the next dependency call: `limitMs` capped to what is left.
   * Throws `DeadlineExceededError` when the budget is already exhausted.
   */
  budgetFor(limitMs: number): number
}

/**
 * Creates a deadline. `now` is injectable so tests can drive it without timers;
 * production always uses the real clock.
 */
export function createDeadline(budgetMs: number, now: () => number = () => Date.now()): Deadline {
  const expiresAt = now() + Math.max(0, budgetMs)

  const remainingMs = (): number => Math.max(0, expiresAt - now())

  return {
    budgetMs,
    expiresAt,
    remainingMs,
    assertAlive() {
      if (remainingMs() <= 0) throw new DeadlineExceededError()
    },
    budgetFor(limitMs: number) {
      const remaining = remainingMs()
      if (remaining <= 0) throw new DeadlineExceededError()
      return Math.max(1, Math.floor(Math.min(limitMs, remaining)))
    },
  }
}
