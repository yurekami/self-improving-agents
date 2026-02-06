import { describe, it, expect } from 'vitest'
import { siaConfigSchema, validationCommandSchema } from '../../../src/config/schema.js'

describe('siaConfigSchema', () => {
  it('validates valid config', () => {
    const validConfig = {
      maxIterations: 25,
      timeLimitMinutes: 60,
      retryLimit: 2,
      idleThreshold: 3,
      maxBudgetUsd: 5,
      branch: 'feature/test',
      autoCommit: false,
      autoCreatePR: false,
      claudeModel: 'opus',
      claudeFlags: ['--flag1', '--flag2'],
      agentsmdPath: 'AGENTS.md',
      progressPath: '.sia/progress.jsonl',
      prdPath: '.sia/prd.json',
      promptTemplatePath: '.sia/templates/custom.hbs',
      validationCommands: [
        {
          name: 'test',
          command: 'npm test',
          type: 'test' as const,
          optional: false,
        },
      ],
      parallel: {
        enabled: true,
        maxWorkers: 5,
        fileOwnership: false,
      },
      dashboard: {
        enabled: false,
        refreshIntervalMs: 1000,
      },
    }

    const result = siaConfigSchema.safeParse(validConfig)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.maxIterations).toBe(25)
      expect(result.data.timeLimitMinutes).toBe(60)
      expect(result.data.retryLimit).toBe(2)
      expect(result.data.idleThreshold).toBe(3)
      expect(result.data.maxBudgetUsd).toBe(5)
      expect(result.data.branch).toBe('feature/test')
      expect(result.data.autoCommit).toBe(false)
      expect(result.data.autoCreatePR).toBe(false)
      expect(result.data.claudeModel).toBe('opus')
      expect(result.data.claudeFlags).toEqual(['--flag1', '--flag2'])
      expect(result.data.validationCommands).toHaveLength(1)
      expect(result.data.parallel.enabled).toBe(true)
      expect(result.data.parallel.maxWorkers).toBe(5)
      expect(result.data.parallel.fileOwnership).toBe(false)
      expect(result.data.dashboard.enabled).toBe(false)
      expect(result.data.dashboard.refreshIntervalMs).toBe(1000)
    }
  })

  it('applies defaults for missing fields', () => {
    const minimalConfig = {}

    const result = siaConfigSchema.safeParse(minimalConfig)
    expect(result.success).toBe(true)
    if (result.success) {
      // Check defaults from DEFAULT_CONFIG
      expect(result.data.maxIterations).toBe(50)
      expect(result.data.timeLimitMinutes).toBe(120)
      expect(result.data.retryLimit).toBe(3)
      expect(result.data.idleThreshold).toBe(5)
      expect(result.data.maxBudgetUsd).toBe(10)
      expect(result.data.branch).toBe('sia/auto')
      expect(result.data.autoCommit).toBe(true)
      expect(result.data.autoCreatePR).toBe(true)
      expect(result.data.claudeModel).toBe('sonnet')
      expect(result.data.claudeFlags).toEqual([])
      expect(result.data.agentsmdPath).toBe('AGENTS.md')
      expect(result.data.progressPath).toBe('.sia/progress.jsonl')
      expect(result.data.prdPath).toBe('.sia/prd.json')
      expect(result.data.promptTemplatePath).toBe('.sia/templates/default.hbs')
      expect(result.data.validationCommands).toEqual([])
      expect(result.data.parallel.enabled).toBe(false)
      expect(result.data.parallel.maxWorkers).toBe(3)
      expect(result.data.parallel.fileOwnership).toBe(true)
      expect(result.data.dashboard.enabled).toBe(true)
      expect(result.data.dashboard.refreshIntervalMs).toBe(500)
    }
  })

  it('rejects invalid types', () => {
    const invalidConfig = {
      maxIterations: 'not-a-number',
      timeLimitMinutes: -5,
      retryLimit: 'invalid',
      autoCommit: 'yes',
      claudeFlags: 'not-an-array',
    }

    const result = siaConfigSchema.safeParse(invalidConfig)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0)
      // Verify it caught type errors
      const paths = result.error.issues.map((issue) => issue.path.join('.'))
      expect(paths).toContain('maxIterations')
      expect(paths).toContain('timeLimitMinutes')
      expect(paths).toContain('retryLimit')
      expect(paths).toContain('autoCommit')
      expect(paths).toContain('claudeFlags')
    }
  })

  it('rejects negative/zero constraints', () => {
    const invalidConfig = {
      maxIterations: 0,
      timeLimitMinutes: 0,
      retryLimit: -1,
      maxBudgetUsd: -5,
      parallel: {
        maxWorkers: 0,
        refreshIntervalMs: 50,
      },
      dashboard: {
        refreshIntervalMs: 50,
      },
    }

    const result = siaConfigSchema.safeParse(invalidConfig)
    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'))
      expect(paths).toContain('maxIterations')
      expect(paths).toContain('timeLimitMinutes')
      expect(paths).toContain('retryLimit')
      expect(paths).toContain('maxBudgetUsd')
      expect(paths).toContain('dashboard.refreshIntervalMs')
    }
  })
})

describe('validationCommandSchema', () => {
  it('validates command config', () => {
    const validCommand = {
      name: 'unit-tests',
      command: 'npm run test:unit',
      type: 'test' as const,
      optional: false,
    }

    const result = validationCommandSchema.safeParse(validCommand)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.name).toBe('unit-tests')
      expect(result.data.command).toBe('npm run test:unit')
      expect(result.data.type).toBe('test')
      expect(result.data.optional).toBe(false)
    }
  })

  it('validates all command types', () => {
    const types = ['test', 'typecheck', 'lint', 'build', 'custom'] as const

    types.forEach((type) => {
      const command = {
        name: `${type}-command`,
        command: `npm run ${type}`,
        type,
        optional: true,
      }

      const result = validationCommandSchema.safeParse(command)
      expect(result.success).toBe(true)
    })
  })

  it('rejects invalid command type', () => {
    const invalidCommand = {
      name: 'invalid',
      command: 'npm run invalid',
      type: 'unknown',
      optional: false,
    }

    const result = validationCommandSchema.safeParse(invalidCommand)
    expect(result.success).toBe(false)
  })

  it('requires all fields', () => {
    const incompleteCommand = {
      name: 'test',
      command: 'npm test',
      // missing type and optional
    }

    const result = validationCommandSchema.safeParse(incompleteCommand)
    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join('.'))
      expect(paths).toContain('type')
      expect(paths).toContain('optional')
    }
  })
})
