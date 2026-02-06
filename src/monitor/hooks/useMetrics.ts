import type { DashboardState } from '../store.js'

export interface DerivedMetrics {
  readonly completionPercent: number
  readonly costPerTask: number
  readonly estimatedRemainingCost: number
}

export function useDerivedMetrics(state: DashboardState): DerivedMetrics {
  const { metrics } = state
  const completionPercent = metrics.totalTasks > 0
    ? (metrics.completedTasks / metrics.totalTasks) * 100
    : 0

  const costPerTask = metrics.completedTasks > 0
    ? metrics.totalCostUsd / metrics.completedTasks
    : 0

  const remaining = metrics.totalTasks - metrics.completedTasks - metrics.failedTasks
  const estimatedRemainingCost = costPerTask * remaining

  return { completionPercent, costPerTask, estimatedRemainingCost }
}
