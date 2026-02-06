import { z } from 'zod'
import { DEFAULT_CONFIG } from './defaults.js'

/**
 * Zod schema for validation command configuration
 */
export const validationCommandSchema = z.object({
  name: z.string(),
  command: z.string(),
  type: z.enum(['test', 'typecheck', 'lint', 'build', 'custom']),
  optional: z.boolean(),
})

/**
 * Zod schema for parallel execution configuration
 */
export const parallelConfigSchema = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.parallel.enabled),
  maxWorkers: z.number().int().min(1).default(DEFAULT_CONFIG.parallel.maxWorkers),
  fileOwnership: z.boolean().default(DEFAULT_CONFIG.parallel.fileOwnership),
})

/**
 * Zod schema for dashboard configuration
 */
export const dashboardConfigSchema = z.object({
  enabled: z.boolean().default(DEFAULT_CONFIG.dashboard.enabled),
  refreshIntervalMs: z.number().int().min(100).default(DEFAULT_CONFIG.dashboard.refreshIntervalMs),
})

/**
 * Zod schema for SIA configuration
 */
export const siaConfigSchema = z.object({
  maxIterations: z.number().int().min(1).default(DEFAULT_CONFIG.maxIterations),
  timeLimitMinutes: z.number().int().min(1).default(DEFAULT_CONFIG.timeLimitMinutes),
  retryLimit: z.number().int().min(0).default(DEFAULT_CONFIG.retryLimit),
  idleThreshold: z.number().int().min(1).default(DEFAULT_CONFIG.idleThreshold),
  maxBudgetUsd: z.number().min(0).default(DEFAULT_CONFIG.maxBudgetUsd),
  branch: z.string().default(DEFAULT_CONFIG.branch),
  autoCommit: z.boolean().default(DEFAULT_CONFIG.autoCommit),
  autoCreatePR: z.boolean().default(DEFAULT_CONFIG.autoCreatePR),
  claudeModel: z.string().default(DEFAULT_CONFIG.claudeModel),
  claudeFlags: z.array(z.string()).readonly().default(DEFAULT_CONFIG.claudeFlags),
  agentsmdPath: z.string().default(DEFAULT_CONFIG.agentsmdPath),
  progressPath: z.string().default(DEFAULT_CONFIG.progressPath),
  prdPath: z.string().default(DEFAULT_CONFIG.prdPath),
  promptTemplatePath: z.string().default(DEFAULT_CONFIG.promptTemplatePath),
  validationCommands: z.array(validationCommandSchema).readonly().default(DEFAULT_CONFIG.validationCommands),
  parallel: parallelConfigSchema.default(DEFAULT_CONFIG.parallel),
  dashboard: dashboardConfigSchema.default(DEFAULT_CONFIG.dashboard),
})
