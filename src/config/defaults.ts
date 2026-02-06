import type { SiaConfig } from '../types.js'

/**
 * Default configuration values for SIA
 */
export const DEFAULT_CONFIG: SiaConfig = {
  maxIterations: 50,
  timeLimitMinutes: 120,
  retryLimit: 3,
  idleThreshold: 5,
  maxBudgetUsd: 10,
  branch: 'sia/auto',
  autoCommit: true,
  autoCreatePR: true,
  claudeModel: 'sonnet',
  claudeFlags: [],
  agentsmdPath: 'AGENTS.md',
  progressPath: '.sia/progress.jsonl',
  prdPath: '.sia/prd.json',
  promptTemplatePath: '.sia/templates/default.hbs',
  validationCommands: [],
  parallel: {
    enabled: false,
    maxWorkers: 3,
    fileOwnership: true,
  },
  dashboard: {
    enabled: true,
    refreshIntervalMs: 500,
  },
}
