import type { Task, IterationResult, LoopMetrics, ValidationReport, StopReason } from '../types.js'

export interface DashboardState {
  readonly tasks: readonly Task[]
  readonly currentTaskId: string | null
  readonly currentIteration: number
  readonly logs: readonly LogEntry[]
  readonly metrics: LoopMetrics
  readonly isRunning: boolean
  readonly stopReason: StopReason | null
}

export interface LogEntry {
  readonly timestamp: string
  readonly level: 'info' | 'pass' | 'fail' | 'warn'
  readonly message: string
}

export function createInitialState(tasks: readonly Task[]): DashboardState {
  return {
    tasks,
    currentTaskId: null,
    currentIteration: 0,
    logs: [],
    metrics: {
      iteration: 0,
      totalTasks: tasks.length,
      completedTasks: 0,
      failedTasks: 0,
      totalCostUsd: 0,
      totalDurationMs: 0,
      passRate: 0,
      avgIterationMs: 0,
    },
    isRunning: true,
    stopReason: null,
  }
}

// Max log entries to keep
const MAX_LOGS = 200

export function addLog(state: DashboardState, entry: LogEntry): DashboardState {
  const logs = [...state.logs, entry].slice(-MAX_LOGS)
  return { ...state, logs }
}
