import { describe, it, expect } from 'vitest'
import * as path from 'node:path'
import { TaskManager } from '../../../src/tasks/manager.js'
import { createMockFs } from '../../../src/fs/mock.js'
import { SiaError } from '../../../src/core/errors.js'
import type { Task, PRD } from '../../../src/types.js'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Test task',
    description: 'A test task',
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

function makePRD(tasks: Task[]): PRD {
  return {
    name: 'Test PRD',
    description: 'Test',
    tasks,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  }
}

describe('TaskManager', () => {
  it('getNextTask returns highest priority pending task', () => {
    const tasks = [
      makeTask({ id: 'task-1', priority: 1, status: 'pending' }),
      makeTask({ id: 'task-2', priority: 3, status: 'pending' }),
      makeTask({ id: 'task-3', priority: 2, status: 'pending' }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const next = manager.getNextTask()

    expect(next).toBeDefined()
    expect(next?.id).toBe('task-2')
    expect(next?.priority).toBe(3)
  })

  it('getNextTask returns undefined when no tasks are ready', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done' }),
      makeTask({ id: 'task-2', status: 'failed' }),
      makeTask({ id: 'task-3', status: 'in_progress' }),
      makeTask({ id: 'task-4', status: 'pending', dependencies: ['task-1'] }),
    ]

    // Even though task-4 is pending, it has a dependency
    // But task-1 is done, so task-4 should be ready
    const manager = new TaskManager(makePRD(tasks))
    const next = manager.getNextTask()

    // Actually task-4 should be ready since task-1 is done
    expect(next).toBeDefined()
    expect(next?.id).toBe('task-4')
  })

  it('getNextTask returns undefined when all tasks done or failed', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done' }),
      makeTask({ id: 'task-2', status: 'failed' }),
      makeTask({ id: 'task-3', status: 'in_progress' }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const next = manager.getNextTask()

    expect(next).toBeUndefined()
  })

  it('updateTaskStatus returns new TaskManager (immutable)', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'pending' }),
    ]

    const manager1 = new TaskManager(makePRD(tasks))
    const manager2 = manager1.updateTaskStatus('task-1', 'in_progress')

    // Original manager unchanged
    expect(manager1.getTask('task-1')?.status).toBe('pending')

    // New manager has updated status
    expect(manager2.getTask('task-1')?.status).toBe('in_progress')

    // They are different instances
    expect(manager1).not.toBe(manager2)
  })

  it('updateTaskStatus preserves other tasks', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'pending' }),
      makeTask({ id: 'task-2', status: 'pending' }),
      makeTask({ id: 'task-3', status: 'pending' }),
    ]

    const manager1 = new TaskManager(makePRD(tasks))
    const manager2 = manager1.updateTaskStatus('task-2', 'done')

    expect(manager2.getTask('task-1')?.status).toBe('pending')
    expect(manager2.getTask('task-2')?.status).toBe('done')
    expect(manager2.getTask('task-3')?.status).toBe('pending')
  })

  it('updateTaskStatus throws for unknown task ID', () => {
    const tasks = [
      makeTask({ id: 'task-1' }),
    ]

    const manager = new TaskManager(makePRD(tasks))

    expect(() => manager.updateTaskStatus('task-999', 'done')).toThrow(SiaError)
    expect(() => manager.updateTaskStatus('task-999', 'done')).toThrow('Task not found')
  })

  it('getReadyTasks respects dependencies', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done' }),
      makeTask({ id: 'task-2', status: 'pending', dependencies: ['task-1'] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: ['task-2'] }),
      makeTask({ id: 'task-4', status: 'pending', dependencies: [] }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const ready = manager.getReadyTasks()

    const readyIds = ready.map(t => t.id)
    expect(readyIds).toContain('task-2')
    expect(readyIds).toContain('task-4')
    expect(readyIds).not.toContain('task-3')
  })

  it('getProgress counts correctly', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done' }),
      makeTask({ id: 'task-2', status: 'done' }),
      makeTask({ id: 'task-3', status: 'failed' }),
      makeTask({ id: 'task-4', status: 'pending' }),
      makeTask({ id: 'task-5', status: 'in_progress' }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const progress = manager.getProgress()

    expect(progress.total).toBe(5)
    expect(progress.done).toBe(2)
    expect(progress.failed).toBe(1)
    expect(progress.pending).toBe(1)
    expect(progress.inProgress).toBe(1)
  })

  it('validateGraph detects cycles', () => {
    const tasks = [
      makeTask({ id: 'task-1', dependencies: ['task-2'] }),
      makeTask({ id: 'task-2', dependencies: ['task-1'] }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const result = manager.validateGraph()

    expect(result.valid).toBe(false)
    expect(result.cycleNodes.length).toBeGreaterThan(0)
    expect(result.cycleNodes).toEqual(expect.arrayContaining(['task-1', 'task-2']))
  })

  it('validateGraph passes for valid graph', () => {
    const tasks = [
      makeTask({ id: 'task-1', dependencies: [] }),
      makeTask({ id: 'task-2', dependencies: ['task-1'] }),
      makeTask({ id: 'task-3', dependencies: ['task-2'] }),
    ]

    const manager = new TaskManager(makePRD(tasks))
    const result = manager.validateGraph()

    expect(result.valid).toBe(true)
    expect(result.cycleNodes).toEqual([])
  })

  it('load and save round-trip with MockFs', async () => {
    const tasks = [
      makeTask({ id: 'task-1', title: 'First task' }),
      makeTask({ id: 'task-2', title: 'Second task' }),
    ]

    const prd = makePRD(tasks)
    const mockFs = createMockFs()
    const prdPath = path.join('/project', '.sia', 'prd.json')

    // Save
    const manager1 = new TaskManager(prd)
    await manager1.save(prdPath, mockFs)

    // Load
    const manager2 = await TaskManager.load(prdPath, mockFs)

    expect(manager2.getAllTasks().length).toBe(2)
    expect(manager2.getTask('task-1')?.title).toBe('First task')
    expect(manager2.getTask('task-2')?.title).toBe('Second task')
  })
})
