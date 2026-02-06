import { describe, it, expect } from 'vitest'
import { CostTracker } from '../../../src/agent/cost-tracker.js'
import { SiaError } from '../../../src/core/errors.js'

describe('CostTracker', () => {
  it('starts with zero cost', () => {
    const tracker = new CostTracker(10.0)

    expect(tracker.getTotalCost()).toBe(0)
    expect(tracker.getIterationCosts()).toHaveLength(0)
  })

  it('records cost from token usage', () => {
    const tracker = new CostTracker(10.0)

    const usage = {
      inputTokens: 1000,
      outputTokens: 500,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      costUsd: 0.05
    }

    tracker.record(usage)

    expect(tracker.getTotalCost()).toBe(0.05)
    expect(tracker.getIterationCosts()).toHaveLength(1)
    expect(tracker.getIterationCosts()[0]).toBe(0.05)
  })

  it('records zero for undefined usage', () => {
    const tracker = new CostTracker(10.0)

    tracker.record(undefined)

    expect(tracker.getTotalCost()).toBe(0)
    expect(tracker.getIterationCosts()).toHaveLength(1)
    expect(tracker.getIterationCosts()[0]).toBe(0)
  })

  it('checkBudget throws SiaError when exceeded', () => {
    const tracker = new CostTracker(1.0)

    tracker.record({ inputTokens: 10000, outputTokens: 5000, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.6 })
    tracker.record({ inputTokens: 10000, outputTokens: 5000, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.6 })

    expect(() => tracker.checkBudget()).toThrow(SiaError)
    expect(() => tracker.checkBudget()).toThrow('Budget exceeded')
  })

  it('checkBudget does not throw when under budget', () => {
    const tracker = new CostTracker(10.0)

    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.05 })

    expect(() => tracker.checkBudget()).not.toThrow()
  })

  it('wouldExceedBudget returns false with no data', () => {
    const tracker = new CostTracker(10.0)

    expect(tracker.wouldExceedBudget()).toBe(false)
  })

  it('wouldExceedBudget predicts based on average', () => {
    const tracker = new CostTracker(1.0)

    // Record 3 iterations, avg = 0.3
    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.3 })
    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.3 })
    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.3 })

    // Total = 0.9, avg = 0.3, next would be 1.2
    expect(tracker.wouldExceedBudget()).toBe(true)
  })

  it('wouldExceedBudget returns false when next iteration fits', () => {
    const tracker = new CostTracker(10.0)

    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 })

    expect(tracker.wouldExceedBudget()).toBe(false)
  })

  it('getRemainingBudget calculates correctly', () => {
    const tracker = new CostTracker(10.0)

    expect(tracker.getRemainingBudget()).toBe(10.0)

    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 3.5 })

    expect(tracker.getRemainingBudget()).toBeCloseTo(6.5)
  })

  it('getAverageCost returns 0 for empty', () => {
    const tracker = new CostTracker(10.0)

    expect(tracker.getAverageCost()).toBe(0)
  })

  it('getAverageCost calculates correctly', () => {
    const tracker = new CostTracker(10.0)

    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.2 })
    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.4 })
    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.6 })

    expect(tracker.getAverageCost()).toBeCloseTo(0.4)
  })

  it('tracks multiple iterations correctly', () => {
    const tracker = new CostTracker(100.0)

    tracker.record({ inputTokens: 1000, outputTokens: 500, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.1 })
    tracker.record({ inputTokens: 2000, outputTokens: 1000, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.2 })
    tracker.record({ inputTokens: 1500, outputTokens: 750, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0.15 })

    expect(tracker.getTotalCost()).toBeCloseTo(0.45)
    expect(tracker.getIterationCosts()).toHaveLength(3)
    expect(tracker.getAverageCost()).toBeCloseTo(0.15)
  })
})
