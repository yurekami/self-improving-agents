import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { calculateRetryDelay, sleep } from '../../../src/core/retry.js'

describe('calculateRetryDelay', () => {
  it('first attempt returns ~baseDelay (1000ms default)', () => {
    const delay = calculateRetryDelay(0)

    // Base: 1000 * 2^0 = 1000
    // Jitter: up to 10% = 100
    // Range: 1000-1100
    expect(delay).toBeGreaterThanOrEqual(1000)
    expect(delay).toBeLessThanOrEqual(1100)
  })

  it('second attempt returns ~2000ms', () => {
    const delay = calculateRetryDelay(1)

    // Base: 1000 * 2^1 = 2000
    // Jitter: up to 10% = 200
    // Range: 2000-2200
    expect(delay).toBeGreaterThanOrEqual(2000)
    expect(delay).toBeLessThanOrEqual(2200)
  })

  it('third attempt returns ~4000ms', () => {
    const delay = calculateRetryDelay(2)

    // Base: 1000 * 2^2 = 4000
    // Jitter: up to 10% = 400
    // Range: 4000-4400
    expect(delay).toBeGreaterThanOrEqual(4000)
    expect(delay).toBeLessThanOrEqual(4400)
  })

  it('caps at 30000ms for high attempts', () => {
    const delay = calculateRetryDelay(10)

    // Base: 1000 * 2^10 = 1024000 (would be way over cap)
    // Should be capped at 30000
    expect(delay).toBe(30000)
  })

  it('custom base delay works', () => {
    const delay = calculateRetryDelay(0, 500)

    // Base: 500 * 2^0 = 500
    // Jitter: up to 10% = 50
    // Range: 500-550
    expect(delay).toBeGreaterThanOrEqual(500)
    expect(delay).toBeLessThanOrEqual(550)
  })

  it('caps custom base delay at 30000ms', () => {
    const delay = calculateRetryDelay(5, 2000)

    // Base: 2000 * 2^5 = 64000 (would be over cap)
    // Should be capped at 30000
    expect(delay).toBe(30000)
  })
})

describe('sleep', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves after specified time', async () => {
    const promise = sleep(1000)

    // Fast-forward time
    vi.advanceTimersByTime(1000)

    await expect(promise).resolves.toBeUndefined()
  })

  it('does not resolve before specified time', async () => {
    const promise = sleep(1000)
    let resolved = false
    promise.then(() => { resolved = true })

    // Fast-forward only 500ms
    vi.advanceTimersByTime(500)

    // Give microtasks a chance to run
    await Promise.resolve()

    expect(resolved).toBe(false)
  })

  it('handles zero delay', async () => {
    const promise = sleep(0)

    vi.advanceTimersByTime(0)

    await expect(promise).resolves.toBeUndefined()
  })
})
