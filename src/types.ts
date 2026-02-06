// === Task Types ===
export type TaskStatus = 'pending' | 'in_progress' | 'done' | 'failed' | 'skipped'

export interface Task {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly acceptanceCriteria: readonly string[]
  readonly dependencies: readonly string[]
  readonly priority: number
  readonly status: TaskStatus
  readonly retries: number
  readonly maxRetries: number
  readonly metadata: Readonly<Record<string, unknown>>
}

export interface PRD {
  readonly name: string
  readonly description: string
  readonly tasks: readonly Task[]
  readonly createdAt: string
  readonly updatedAt: string
}

// === Loop Types ===
export type LoopState = 'idle' | 'running' | 'paused' | 'stopping' | 'stopped'

export type StopReason =
  | 'all_done'
  | 'max_iterations'
  | 'time_limit'
  | 'budget_exceeded'
  | 'idle'
  | 'user_stopped'
  | 'fatal_error'

export interface IterationResult {
  readonly iterationId: string
  readonly taskId: string
  readonly status: 'success' | 'failure' | 'skipped'
  readonly agentOutput: string
  readonly learnings: readonly string[]
  readonly filesChanged: readonly string[]
  readonly validation: ValidationReport
  readonly durationMs: number
  readonly tokenUsage: TokenUsage
  readonly timestamp: string
}

export interface TokenUsage {
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly costUsd: number
}

export interface LoopMetrics {
  readonly iteration: number
  readonly totalTasks: number
  readonly completedTasks: number
  readonly failedTasks: number
  readonly totalCostUsd: number
  readonly totalDurationMs: number
  readonly passRate: number
  readonly avgIterationMs: number
}

// === Config Types ===
export interface ValidationCommandConfig {
  readonly name: string
  readonly command: string
  readonly type: 'test' | 'typecheck' | 'lint' | 'build' | 'custom'
  readonly optional: boolean
}

export interface ParallelConfig {
  readonly enabled: boolean
  readonly maxWorkers: number
  readonly fileOwnership: boolean
}

export interface DashboardConfig {
  readonly enabled: boolean
  readonly refreshIntervalMs: number
}

export interface SiaConfig {
  readonly maxIterations: number
  readonly timeLimitMinutes: number
  readonly retryLimit: number
  readonly idleThreshold: number
  readonly maxBudgetUsd: number
  readonly branch: string
  readonly autoCommit: boolean
  readonly autoCreatePR: boolean
  readonly claudeModel: string
  readonly claudeFlags: readonly string[]
  readonly agentsmdPath: string
  readonly progressPath: string
  readonly prdPath: string
  readonly promptTemplatePath: string
  readonly validationCommands: readonly ValidationCommandConfig[]
  readonly parallel: ParallelConfig
  readonly dashboard: DashboardConfig
}

// === Agent Types ===
export interface AgentRequest {
  readonly prompt: string
  readonly systemPrompt?: string
  readonly model?: string
  readonly flags?: readonly string[]
  readonly workingDirectory: string
  readonly timeoutMs?: number
  readonly outputFormat?: 'text' | 'json' | 'stream-json'
  readonly permissionMode?: string
  readonly maxBudgetUsd?: number
}

export interface AgentResponse {
  readonly output: string
  readonly exitCode: number
  readonly durationMs: number
  readonly tokenUsage?: TokenUsage
}

// === Validation Types ===
export interface ValidationResult {
  readonly name: string
  readonly type: 'test' | 'typecheck' | 'lint' | 'build' | 'custom'
  readonly passed: boolean
  readonly output: string
  readonly durationMs: number
  readonly optional: boolean
}

export interface ValidationReport {
  readonly results: readonly ValidationResult[]
  readonly passed: boolean
  readonly durationMs: number
}

// === Events ===
export interface SiaEvents {
  'iteration:start': { iteration: number; taskId: string }
  'iteration:end': { result: IterationResult }
  'task:start': { task: Task }
  'task:complete': { task: Task; result: IterationResult }
  'task:fail': { task: Task; error: string }
  'validation:start': { checks: string[] }
  'validation:end': { report: ValidationReport }
  'commit': { hash: string; message: string }
  'memory:update': { learnings: string[] }
  'loop:pause': Record<string, never>
  'loop:resume': Record<string, never>
  'loop:stop': { reason: StopReason }
  'metrics:update': { metrics: LoopMetrics }
}

// === Controller State ===
export interface ControllerState {
  readonly status: LoopState
  readonly currentTaskId?: string
  readonly currentIteration?: number
  readonly startedAt?: string
  readonly pausedAt?: string
}

// === Error Types ===
export type SiaErrorCode =
  | 'CONFIG_INVALID'
  | 'CONFIG_NOT_FOUND'
  | 'PRD_INVALID'
  | 'AGENT_UNAVAILABLE'
  | 'AGENT_TIMEOUT'
  | 'AGENT_ERROR'
  | 'VALIDATION_FAILED'
  | 'GIT_ERROR'
  | 'DEPENDENCY_CYCLE'
  | 'BUDGET_EXCEEDED'
  | 'LOCK_CONFLICT'
  | 'SHUTDOWN_REQUESTED'
