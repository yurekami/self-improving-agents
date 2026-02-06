import { describe, it, expect } from 'vitest'
import * as path from 'node:path'
import { loadConfig } from '../../../src/config/loader.js'
import { createMockFs } from '../../../src/fs/mock.js'
import { SiaError } from '../../../src/core/errors.js'

describe('loadConfig', () => {
  it('loads config from .sia.json successfully', async () => {
    const validConfig = {
      maxIterations: 25,
      claudeModel: 'opus',
    }

    const mockFs = createMockFs({
      [path.join('/project', '.sia.json')]: JSON.stringify(validConfig),
    })

    const config = await loadConfig('/project', mockFs)
    expect(config.maxIterations).toBe(25)
    expect(config.claudeModel).toBe('opus')
    // Check defaults are applied
    expect(config.timeLimitMinutes).toBe(120)
    expect(config.retryLimit).toBe(3)
  })

  it('loads config from .sia/config.json as fallback', async () => {
    const validConfig = {
      maxIterations: 30,
      claudeModel: 'sonnet',
    }

    const mockFs = createMockFs({
      [path.join('/project', '.sia', 'config.json')]: JSON.stringify(validConfig),
    })

    const config = await loadConfig('/project', mockFs)
    expect(config.maxIterations).toBe(30)
    expect(config.claudeModel).toBe('sonnet')
    expect(config.timeLimitMinutes).toBe(120)
  })

  it('throws CONFIG_NOT_FOUND when no config exists', async () => {
    const mockFs = createMockFs()

    try {
      await loadConfig('/project', mockFs)
      expect.fail('Should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(SiaError)
      if (error instanceof SiaError) {
        expect(error.code).toBe('CONFIG_NOT_FOUND')
      }
    }
  })

  it('throws CONFIG_INVALID for malformed JSON', async () => {
    const mockFs = createMockFs({
      [path.join('/project', '.sia.json')]: '{ invalid json }',
    })

    try {
      await loadConfig('/project', mockFs)
      expect.fail('Should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(SiaError)
      if (error instanceof SiaError) {
        expect(error.code).toBe('CONFIG_INVALID')
      }
    }
  })

  it('throws CONFIG_INVALID for invalid config values', async () => {
    const invalidConfig = {
      maxIterations: -5,
      timeLimitMinutes: 0,
      claudeModel: 123,
    }

    const mockFs = createMockFs({
      [path.join('/project', '.sia.json')]: JSON.stringify(invalidConfig),
    })

    try {
      await loadConfig('/project', mockFs)
      expect.fail('Should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(SiaError)
      if (error instanceof SiaError) {
        expect(error.code).toBe('CONFIG_INVALID')
      }
    }
  })

  it('applies defaults for partial config', async () => {
    const partialConfig = {
      maxIterations: 10,
    }

    const mockFs = createMockFs({
      [path.join('/project', '.sia.json')]: JSON.stringify(partialConfig),
    })

    const config = await loadConfig('/project', mockFs)
    expect(config.maxIterations).toBe(10)
    // Verify defaults are applied
    expect(config.timeLimitMinutes).toBe(120)
    expect(config.retryLimit).toBe(3)
    expect(config.idleThreshold).toBe(5)
    expect(config.maxBudgetUsd).toBe(10)
    expect(config.branch).toBe('sia/auto')
    expect(config.autoCommit).toBe(true)
    expect(config.autoCreatePR).toBe(true)
    expect(config.claudeModel).toBe('sonnet')
    expect(config.claudeFlags).toEqual([])
    expect(config.agentsmdPath).toBe('AGENTS.md')
    expect(config.progressPath).toBe('.sia/progress.jsonl')
    expect(config.prdPath).toBe('.sia/prd.json')
    expect(config.promptTemplatePath).toBe('.sia/templates/default.hbs')
    expect(config.validationCommands).toEqual([])
    expect(config.parallel.enabled).toBe(false)
    expect(config.parallel.maxWorkers).toBe(3)
    expect(config.parallel.fileOwnership).toBe(true)
    expect(config.dashboard.enabled).toBe(true)
    expect(config.dashboard.refreshIntervalMs).toBe(500)
  })
})
