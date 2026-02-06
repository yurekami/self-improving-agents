import { describe, it, expect } from 'vitest'
import { createStopConditions } from '../../../src/core/stop-conditions.js'
import { DEFAULT_CONFIG } from '../../../src/config/defaults.js'
import { CostTracker } from '../../../src/agent/cost-tracker.js'
import { TaskManager } from '../../../src/tasks/manager.js'
import type { Task, PRD } from '../../../src/types.js'

describe('createStopConditions', () => {
  const createMockTask = (id: string, status: Task['status'] = 'pending'): Task => ({
    id,
    title: `Task ${id}`,
    description: 'Test task',
    acceptanceCriteria: [],
    dependencies: [],
    priority: 1,
    status,
    retries: 0,
    maxRetries: 3,
    metadata: {},
  })

  const createMockPRD = (tasks: Task[]): PRD => ({
    name: 'Test PRD',
    description: 'Test',
    tasks,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })

  it('all_done: triggers when all tasks are done or failed', () => {
    const tasks = [
      createMockTask('1', 'done'),
      createMockTask('2', 'done'),
      createMockTask('3', 'failed'),
    ]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      Date.now(),
      () => 0
    )

    const allDone = conditions.find(c => c.reason === 'all_done')
    expect(allDone).toBeDefined()
    expect(allDone?.check()).toBe(true)
  })

  it('all_done: does not trigger when tasks are pending', () => {
    const tasks = [
      createMockTask('1', 'done'),
      createMockTask('2', 'pending'),
      createMockTask('3', 'in_progress'),
    ]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      Date.now(),
      () => 0
    )

    const allDone = conditions.find(c => c.reason === 'all_done')
    expect(allDone?.check()).toBe(false)
  })

  it('max_iterations: triggers at config.maxIterations', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => DEFAULT_CONFIG.maxIterations,
      Date.now(),
      () => 0
    )

    const maxIter = conditions.find(c => c.reason === 'max_iterations')
    expect(maxIter?.check()).toBe(true)
  })

  it('max_iterations: does not trigger below limit', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => DEFAULT_CONFIG.maxIterations - 1,
      Date.now(),
      () => 0
    )

    const maxIter = conditions.find(c => c.reason === 'max_iterations')
    expect(maxIter?.check()).toBe(false)
  })

  it('budget_exceeded: triggers when costTracker.wouldExceedBudget', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(0.01) // Very low budget

    // Simulate high cost to trigger budget exceeded
    costTracker.record({
      inputTokens: 1000000,
      outputTokens: 1000000,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      costUsd: 10,
    })

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      Date.now(),
      () => 0
    )

    const budgetExceeded = conditions.find(c => c.reason === 'budget_exceeded')
    expect(budgetExceeded?.check()).toBe(true)
  })

  it('idle: triggers at config.idleThreshold', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      Date.now(),
      () => DEFAULT_CONFIG.idleThreshold
    )

    const idle = conditions.find(c => c.reason === 'idle')
    expect(idle?.check()).toBe(true)
  })

  it('time_limit: triggers after config.timeLimitMinutes', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const startTime = Date.now() - (DEFAULT_CONFIG.timeLimitMinutes * 60 * 1000 + 1000)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      startTime,
      () => 0
    )

    const timeLimit = conditions.find(c => c.reason === 'time_limit')
    expect(timeLimit?.check()).toBe(true)
  })

  it('returns all 5 conditions', () => {
    const tasks = [createMockTask('1', 'pending')]
    const prd = createMockPRD(tasks)
    const taskManager = new TaskManager(prd)
    const costTracker = new CostTracker(DEFAULT_CONFIG.maxBudgetUsd)

    const conditions = createStopConditions(
      DEFAULT_CONFIG,
      () => taskManager,
      costTracker,
      () => 1,
      Date.now(),
      () => 0
    )

    expect(conditions).toHaveLength(5)
    expect(conditions.map(c => c.reason).sort()).toEqual([
      'all_done',
      'budget_exceeded',
      'idle',
      'max_iterations',
      'time_limit',
    ])
  })
})
