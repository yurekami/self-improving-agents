export type {
  Task,
  TaskStatus,
  PRD,
  SiaConfig,
  LoopState,
  StopReason,
  IterationResult,
  AgentRequest,
  AgentResponse,
  SiaEvents,
  ValidationReport,
  ValidationResult,
  TokenUsage,
  LoopMetrics,
  ParallelConfig,
  DashboardConfig,
  ValidationCommandConfig,
  ControllerState,
  SiaErrorCode,
} from './types.js'

// Core
export { LoopEngine } from './core/engine.js'
export { SiaError } from './core/errors.js'
export { IterationRunner } from './core/iteration.js'
export { LoopController } from './core/controller.js'
export { ShutdownHandler } from './core/shutdown.js'
export { createStopConditions } from './core/stop-conditions.js'
export { createEventEmitter } from './core/events.js'
export type { SiaEventEmitter } from './core/events.js'

// Config
export { loadConfig } from './config/loader.js'
export { DEFAULT_CONFIG } from './config/defaults.js'
export { siaConfigSchema } from './config/schema.js'

// Tasks
export { TaskManager } from './tasks/manager.js'
export { topologicalSort, getReadyTasks } from './tasks/graph.js'

// Agent
export { AgentAdapter } from './agent/adapter.js'
export { TemplateEngine } from './agent/templates.js'
export { CostTracker } from './agent/cost-tracker.js'
export { parseStreamJsonOutput, parsePlainTextOutput } from './agent/response-parser.js'

// Validation
export { ValidationPipeline } from './validation/pipeline.js'
export { detectValidationCommands } from './validation/detector.js'

// Git
export { GitManager } from './git/manager.js'
export { buildCommitMessage } from './git/commit-message.js'
export { createPR } from './git/pr-creator.js'

// Memory
export { AgentsMd } from './memory/agents-md.js'
export { ProgressLog } from './memory/progress.js'
export { ContextBuilder } from './memory/context-builder.js'
export { extractLearningsFromOutput } from './memory/learnings.js'

// Filesystem
export { createRealFs } from './fs/real.js'
export { createMockFs } from './fs/mock.js'
export type { FileSystem } from './fs/types.js'

// CLI
export { createProgram } from './cli/index.js'
