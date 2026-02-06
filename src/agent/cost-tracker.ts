import type { TokenUsage } from '../types.js'
import { SiaError } from '../core/errors.js'

export class CostTracker {
  private totalCostUsd = 0
  private iterationCosts: number[] = []

  constructor(private readonly maxBudgetUsd: number) {}

  // Record cost from an iteration
  record(usage: TokenUsage | undefined): void {
    const cost = usage?.costUsd ?? 0
    this.totalCostUsd += cost
    this.iterationCosts.push(cost)
  }

  // Check if budget is exceeded. Throws SiaError if so.
  checkBudget(): void {
    if (this.totalCostUsd >= this.maxBudgetUsd) {
      throw new SiaError(
        'BUDGET_EXCEEDED',
        `Budget exceeded: $${this.totalCostUsd.toFixed(4)} >= $${this.maxBudgetUsd.toFixed(2)}`,
      )
    }
  }

  // Check if the next iteration would likely exceed budget
  wouldExceedBudget(): boolean {
    if (this.iterationCosts.length === 0) return false
    const avgCost = this.totalCostUsd / this.iterationCosts.length
    return (this.totalCostUsd + avgCost) >= this.maxBudgetUsd
  }

  getTotalCost(): number { return this.totalCostUsd }
  getIterationCosts(): readonly number[] { return this.iterationCosts }
  getAverageCost(): number {
    if (this.iterationCosts.length === 0) return 0
    return this.totalCostUsd / this.iterationCosts.length
  }
  getRemainingBudget(): number { return this.maxBudgetUsd - this.totalCostUsd }
}
