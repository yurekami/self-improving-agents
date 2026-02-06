import { describe, it, expect } from 'vitest'
import { ValidationPipeline } from '../../../src/validation/pipeline.js'
import { DEFAULT_CONFIG } from '../../../src/config/defaults.js'
import { createMockFs } from '../../../src/fs/mock.js'
import type { SiaConfig } from '../../../src/types.js'

describe('ValidationPipeline', () => {
  it('passes with no validation commands configured and no auto-detect', async () => {
    const config: SiaConfig = {
      ...DEFAULT_CONFIG,
      validationCommands: [],
    }
    const fs = createMockFs({}) // No tsconfig.json or package.json
    const pipeline = new ValidationPipeline(config, '/project', fs)

    const report = await pipeline.run()

    expect(report.passed).toBe(true)
    expect(report.results).toEqual([])
    expect(report.durationMs).toBeGreaterThanOrEqual(0)
  })

  it('auto-detects TypeScript when tsconfig.json exists', async () => {
    const config: SiaConfig = {
      ...DEFAULT_CONFIG,
      validationCommands: [],
    }
    const fs = createMockFs({
      '/project/tsconfig.json': '{}',
    })
    const pipeline = new ValidationPipeline(config, '/project', fs)

    const report = await pipeline.run()

    // Should have auto-detected TypeScript check
    // The command will fail (no real tsc), so the result will be a failure
    expect(report.results.length).toBeGreaterThan(0)
    expect(report.results[0].name).toBe('TypeScript')
    expect(report.results[0].type).toBe('typecheck')
  })

  it('returns report with durationMs', async () => {
    const config: SiaConfig = {
      ...DEFAULT_CONFIG,
      validationCommands: [],
    }
    const fs = createMockFs({})
    const pipeline = new ValidationPipeline(config, '/project', fs)

    const report = await pipeline.run()

    expect(typeof report.durationMs).toBe('number')
    expect(report.durationMs).toBeGreaterThanOrEqual(0)
  })
})
