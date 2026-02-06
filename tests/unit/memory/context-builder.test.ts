import { describe, it, expect } from 'vitest'
import { ContextBuilder } from '../../../src/memory/context-builder.js'
import { createMockFs } from '../../../src/fs/mock.js'
import { DEFAULT_CONFIG } from '../../../src/config/defaults.js'
import type { Task, IterationResult, TokenUsage, ValidationReport } from '../../../src/types.js'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'test-task',
    title: 'Test task',
    description: 'Test task description',
    acceptanceCriteria: ['It works'],
    dependencies: [],
    priority: 1,
    status: 'pending',
    retries: 0,
    maxRetries: 3,
    metadata: {},
    ...overrides,
  }
}

function makeIterationResult(overrides: Partial<IterationResult> = {}): IterationResult {
  const emptyReport: ValidationReport = { results: [], passed: true, durationMs: 0 }
  const emptyUsage: TokenUsage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 }
  return {
    iterationId: 'iter-1',
    taskId: 'task-1',
    status: 'success',
    agentOutput: 'done',
    learnings: [],
    filesChanged: ['src/index.ts'],
    validation: emptyReport,
    durationMs: 1000,
    tokenUsage: emptyUsage,
    timestamp: new Date().toISOString(),
    ...overrides,
  }
}

describe('ContextBuilder', () => {
  const task = makeTask()

  it('includes AGENTS.md content in context', async () => {
    const fs = createMockFs({
      '/project/AGENTS.md': '# Project\n\nProject knowledge here',
    })
    const builder = new ContextBuilder(fs, DEFAULT_CONFIG, '/project')

    const context = await builder.build(task)

    expect(context).toContain('Project knowledge here')
  })

  it('returns context without AGENTS.md if file does not exist', async () => {
    const fs = createMockFs()
    const builder = new ContextBuilder(fs, DEFAULT_CONFIG, '/project')

    const context = await builder.build(task)

    expect(context).not.toContain('Project Knowledge')
  })

  it('includes previous errors when provided', async () => {
    const fs = createMockFs()
    const builder = new ContextBuilder(fs, DEFAULT_CONFIG, '/project')

    const previousErrors = [
      'Error: Type mismatch in module',
      'Error: Undefined variable',
    ]

    const context = await builder.build(task, previousErrors)

    expect(context).toContain('Type mismatch in module')
    expect(context).toContain('Undefined variable')
  })

  it('trims oldest sections when exceeding token budget', async () => {
    const largeContent = '# AGENTS.md\n\n' + 'x'.repeat(40000)
    const fs = createMockFs({
      '/project/AGENTS.md': largeContent,
    })
    const builder = new ContextBuilder(fs, DEFAULT_CONFIG, '/project')

    const previousErrors = ['Error to keep visible']
    const context = await builder.build(task, previousErrors)

    // Should be trimmed to approximately 8000 tokens (32000 chars)
    const estimatedTokens = Math.ceil(context.length / 4)
    expect(estimatedTokens).toBeLessThanOrEqual(8500)
  })

  it('includes recent progress entries', async () => {
    const entries = [
      makeIterationResult({ taskId: 'task-1', filesChanged: ['a.ts'] }),
      makeIterationResult({ taskId: 'task-2', filesChanged: ['b.ts', 'c.ts'] }),
    ]
    const jsonl = entries.map(e => JSON.stringify(e)).join('\n')

    const fs = createMockFs({
      '/project/.sia/progress.jsonl': jsonl,
    })
    const builder = new ContextBuilder(fs, DEFAULT_CONFIG, '/project')

    const context = await builder.build(task)

    expect(context).toContain('task-1')
    expect(context).toContain('task-2')
  })
})
