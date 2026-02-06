import type { StopReason, SiaConfig } from '../types.js'
import type { TaskManager } from '../tasks/manager.js'
import type { CostTracker } from '../agent/cost-tracker.js'

export interface StopCheck {
  readonly reason: StopReason
  check(): boolean
}

/**
 * Create composable stop condition checks for the main loop.
 * Each condition returns its StopReason and a check() function
 * that returns true when that condition is met.
 *
 * Uses thunks for taskManager, iteration, and idleCount so the
 * checks always read the latest mutable state.
 */
export function createStopConditions(
  config: SiaConfig,
  taskManager: () => TaskManager,
  costTracker: CostTracker,
  iteration: () => number,
  startTime: number,
  idleCount: () => number,
): readonly StopCheck[] {
  return [
    {
      reason: 'all_done' as const,
      check(): boolean {
        const progress = taskManager().getProgress()
        const finishedCount = progress.done + progress.failed
        // All tasks are in a terminal state (done, failed, or skipped)
        return progress.total > 0 && finishedCount >= progress.total
      },
    },
    {
      reason: 'max_iterations' as const,
      check(): boolean {
        return iteration() >= config.maxIterations
      },
    },
    {
      reason: 'time_limit' as const,
      check(): boolean {
        const elapsed = Date.now() - startTime
        const limitMs = config.timeLimitMinutes * 60 * 1000
        return elapsed >= limitMs
      },
    },
    {
      reason: 'budget_exceeded' as const,
      check(): boolean {
        return costTracker.wouldExceedBudget()
      },
    },
    {
      reason: 'idle' as const,
      check(): boolean {
        return idleCount() >= config.idleThreshold
      },
    },
  ]
}
