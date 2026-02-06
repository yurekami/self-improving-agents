import { describe, it, expect } from 'vitest'
import { topologicalSort, getReadyTasks } from '../../../src/tasks/graph.js'
import type { Task } from '../../../src/types.js'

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

describe('topologicalSort', () => {
  it('sorts linear chain correctly (A -> B -> C)', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: [] }),
      makeTask({ id: 'B', dependencies: ['A'] }),
      makeTask({ id: 'C', dependencies: ['B'] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(false)
    expect(result.cycleNodes).toEqual([])
    expect(result.sorted).toEqual(['A', 'B', 'C'])
  })

  it('handles diamond dependencies', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: [] }),
      makeTask({ id: 'B', dependencies: ['A'] }),
      makeTask({ id: 'C', dependencies: ['A'] }),
      makeTask({ id: 'D', dependencies: ['B', 'C'] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(false)
    expect(result.cycleNodes).toEqual([])
    expect(result.sorted.length).toBe(4)
    // A must come before B and C
    expect(result.sorted.indexOf('A')).toBeLessThan(result.sorted.indexOf('B'))
    expect(result.sorted.indexOf('A')).toBeLessThan(result.sorted.indexOf('C'))
    // B and C must come before D
    expect(result.sorted.indexOf('B')).toBeLessThan(result.sorted.indexOf('D'))
    expect(result.sorted.indexOf('C')).toBeLessThan(result.sorted.indexOf('D'))
  })

  it('detects simple cycle (A -> B -> A)', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: ['B'] }),
      makeTask({ id: 'B', dependencies: ['A'] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(true)
    expect(result.sorted).toEqual([])
    expect(result.cycleNodes.length).toBeGreaterThan(0)
    expect(result.cycleNodes).toEqual(expect.arrayContaining(['A', 'B']))
  })

  it('detects 3-node cycle', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: ['C'] }),
      makeTask({ id: 'B', dependencies: ['A'] }),
      makeTask({ id: 'C', dependencies: ['B'] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(true)
    expect(result.sorted).toEqual([])
    expect(result.cycleNodes.length).toBeGreaterThan(0)
    expect(result.cycleNodes).toEqual(expect.arrayContaining(['A', 'B', 'C']))
  })

  it('handles tasks with no dependencies', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: [] }),
      makeTask({ id: 'B', dependencies: [] }),
      makeTask({ id: 'C', dependencies: [] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(false)
    expect(result.cycleNodes).toEqual([])
    expect(result.sorted.length).toBe(3)
    expect(result.sorted).toEqual(expect.arrayContaining(['A', 'B', 'C']))
  })

  it('returns cycleNodes for invalid dependency references', () => {
    const tasks = [
      makeTask({ id: 'A', dependencies: ['NONEXISTENT'] }),
    ]

    const result = topologicalSort(tasks)

    expect(result.hasCycle).toBe(true)
    expect(result.sorted).toEqual([])
    expect(result.cycleNodes).toEqual(expect.arrayContaining(['A', 'NONEXISTENT']))
  })
})

describe('getReadyTasks', () => {
  it('returns only pending tasks with done dependencies', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done', dependencies: [] }),
      makeTask({ id: 'task-2', status: 'pending', dependencies: ['task-1'] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: ['task-1'] }),
      makeTask({ id: 'task-4', status: 'pending', dependencies: ['task-2'] }),
    ]

    const ready = getReadyTasks(tasks)
    const readyIds = ready.map(t => t.id)

    expect(readyIds).toContain('task-2')
    expect(readyIds).toContain('task-3')
    expect(readyIds).not.toContain('task-4')
  })

  it('sorts by priority descending', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'pending', priority: 1, dependencies: [] }),
      makeTask({ id: 'task-2', status: 'pending', priority: 5, dependencies: [] }),
      makeTask({ id: 'task-3', status: 'pending', priority: 3, dependencies: [] }),
    ]

    const ready = getReadyTasks(tasks)

    expect(ready[0].id).toBe('task-2')
    expect(ready[0].priority).toBe(5)
    expect(ready[1].id).toBe('task-3')
    expect(ready[1].priority).toBe(3)
    expect(ready[2].id).toBe('task-1')
    expect(ready[2].priority).toBe(1)
  })

  it('excludes in_progress and done tasks', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done', dependencies: [] }),
      makeTask({ id: 'task-2', status: 'in_progress', dependencies: [] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: [] }),
      makeTask({ id: 'task-4', status: 'failed', dependencies: [] }),
    ]

    const ready = getReadyTasks(tasks)
    const readyIds = ready.map(t => t.id)

    expect(readyIds).toEqual(['task-3'])
  })

  it('returns empty when all deps not met', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'pending', dependencies: [] }),
      makeTask({ id: 'task-2', status: 'pending', dependencies: ['task-1'] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: ['task-2'] }),
    ]

    const ready = getReadyTasks(tasks)
    const readyIds = ready.map(t => t.id)

    // Only task-1 has no dependencies and is pending
    expect(readyIds).toEqual(['task-1'])
  })

  it('handles tasks with multiple dependencies', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done', dependencies: [] }),
      makeTask({ id: 'task-2', status: 'done', dependencies: [] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: ['task-1', 'task-2'] }),
      makeTask({ id: 'task-4', status: 'pending', dependencies: ['task-1'] }),
    ]

    const ready = getReadyTasks(tasks)
    const readyIds = ready.map(t => t.id)

    expect(readyIds).toContain('task-3')
    expect(readyIds).toContain('task-4')
  })

  it('excludes tasks with partially met dependencies', () => {
    const tasks = [
      makeTask({ id: 'task-1', status: 'done', dependencies: [] }),
      makeTask({ id: 'task-2', status: 'pending', dependencies: [] }),
      makeTask({ id: 'task-3', status: 'pending', dependencies: ['task-1', 'task-2'] }),
    ]

    const ready = getReadyTasks(tasks)
    const readyIds = ready.map(t => t.id)

    // task-2 is ready (no deps)
    // task-3 is NOT ready (task-2 is pending, not done)
    expect(readyIds).toContain('task-2')
    expect(readyIds).not.toContain('task-3')
  })
})
