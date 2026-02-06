import { describe, it, expect } from 'vitest'
import { TaskQueue } from '../../../src/orchestrator/task-queue.js'
import { createMockFs } from '../../../src/fs/mock.js'

function makeTask(id: string, status: 'pending' | 'in_progress' | 'done' | 'failed' | 'skipped' = 'pending') {
  return {
    id,
    title: `Task ${id}`,
    description: '',
    acceptanceCriteria: [],
    dependencies: [],
    priority: 1,
    status,
    retries: 0,
    maxRetries: 3,
    metadata: {},
  }
}

describe('TaskQueue', () => {
  it('initialize creates queue file', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1'), makeTask('task-2')]
    await queue.initialize(tasks)

    const queuePath = `${baseDir}/.sia/queue.json`
    expect(await fs.exists(queuePath)).toBe(true)

    const content = await fs.readFile(queuePath)
    const parsed = JSON.parse(content)
    expect(parsed).toHaveLength(2)
    expect(parsed[0].id).toBe('task-1')
    expect(parsed[1].id).toBe('task-2')
  })

  it('claim returns pending task and marks as in_progress', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1'), makeTask('task-2')]
    await queue.initialize(tasks)

    const claimed = await queue.claim('worker-1')
    expect(claimed).toBeDefined()
    expect(claimed?.id).toBe('task-1')
    // claim() returns the task before marking in_progress in the queue
    expect(claimed?.status).toBe('pending')

    const queuePath = `${baseDir}/.sia/queue.json`
    const content = await fs.readFile(queuePath)
    const parsed = JSON.parse(content)
    expect(parsed[0].status).toBe('in_progress')
  })

  it('claim returns undefined when no pending tasks', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1', 'done')]
    await queue.initialize(tasks)

    const claimed = await queue.claim('worker-1')
    expect(claimed).toBeUndefined()
  })

  it('release sets task back to pending', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1')]
    await queue.initialize(tasks)

    await queue.claim('worker-1')
    await queue.release('task-1')

    const queuePath = `${baseDir}/.sia/queue.json`
    const content = await fs.readFile(queuePath)
    const parsed = JSON.parse(content)
    expect(parsed[0].status).toBe('pending')
  })

  it('complete marks task as done', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1')]
    await queue.initialize(tasks)

    await queue.claim('worker-1')
    await queue.complete('task-1')

    const queuePath = `${baseDir}/.sia/queue.json`
    const content = await fs.readFile(queuePath)
    const parsed = JSON.parse(content)
    expect(parsed[0].status).toBe('done')
  })

  it('claim skips already claimed tasks', async () => {
    const fs = createMockFs()
    const baseDir = '/test-project'
    const queue = new TaskQueue(fs, baseDir)

    const tasks = [makeTask('task-1'), makeTask('task-2'), makeTask('task-3')]
    await queue.initialize(tasks)

    const first = await queue.claim('worker-1')
    expect(first?.id).toBe('task-1')

    const second = await queue.claim('worker-2')
    expect(second?.id).toBe('task-2')

    const third = await queue.claim('worker-3')
    expect(third?.id).toBe('task-3')

    const queuePath = `${baseDir}/.sia/queue.json`
    const content = await fs.readFile(queuePath)
    const parsed = JSON.parse(content)
    expect(parsed.filter((t: { status: string }) => t.status === 'in_progress')).toHaveLength(3)
  })
})
