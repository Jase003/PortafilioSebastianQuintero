/**
 * Request budget: remaining time, capped dependency timeouts and abort signal.
 */
import { describe, expect, it } from 'vitest'
import {
  createDeadline,
  DeadlineExceededError,
  DEADLINE_EXCEEDED_CODE,
  isDeadlineExceeded,
} from './deadline'

const START = Date.parse('2026-12-13T18:00:00.000Z')

describe('createDeadline', () => {
  it('reports the time left and never goes below zero', () => {
    let now = START
    const deadline = createDeadline(9000, () => now)
    expect(deadline.expiresAt).toBe(START + 9000)
    expect(deadline.remainingMs()).toBe(9000)

    now += 4000
    expect(deadline.remainingMs()).toBe(5000)

    now += 10_000
    expect(deadline.remainingMs()).toBe(0)
  })

  it('caps a dependency timeout to the remaining budget', () => {
    let now = START
    const deadline = createDeadline(9000, () => now)
    expect(deadline.budgetFor(5000)).toBe(5000)

    now += 8000
    expect(deadline.budgetFor(5000)).toBe(1000)
  })

  it('never returns a timeout below one millisecond', () => {
    let now = START
    const deadline = createDeadline(9000, () => now)
    now += 8999.5
    expect(deadline.budgetFor(5000)).toBe(1)
  })

  it('throws when the budget is exhausted', () => {
    let now = START
    const deadline = createDeadline(50, () => now)
    deadline.assertAlive()
    now += 50

    expect(() => deadline.assertAlive()).toThrow(DeadlineExceededError)
    expect(() => deadline.budgetFor(5000)).toThrow(DeadlineExceededError)
  })

  it('exposes a stable internal code for logs and envelopes', () => {
    const error = new DeadlineExceededError()
    expect(error.code).toBe(DEADLINE_EXCEEDED_CODE)
    expect(isDeadlineExceeded(error)).toBe(true)
    expect(isDeadlineExceeded(new Error('other'))).toBe(false)
    expect(isDeadlineExceeded(null)).toBe(false)
  })

  it('treats a non-positive budget as already exhausted', () => {
    const deadline = createDeadline(0, () => START)
    expect(deadline.remainingMs()).toBe(0)
    expect(() => deadline.assertAlive()).toThrow(DeadlineExceededError)
  })
})
