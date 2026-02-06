import type { FileSystem } from '../fs/types.js'
import type { Task } from '../types.js'

export class TaskQueue {
  private readonly queuePath: string
  private readonly lockPath: string

  constructor(
    private readonly fs: FileSystem,
    baseDir: string,
  ) {
    this.queuePath = fs.join(baseDir, '.sia', 'queue.json')
    this.lockPath = fs.join(baseDir, '.sia', 'queue.lock')
  }

  /**
   * Atomically claim the next available task for a worker
   */
  async claim(workerId: string): Promise<Task | undefined> {
    // Simple file-based locking: try to create lock file
    const maxRetries = 10
    for (let i = 0; i < maxRetries; i++) {
      try {
        // Check if lock exists
        if (await this.fs.exists(this.lockPath)) {
          // Check if lock is stale (>30s old)
          const stat = await this.fs.stat(this.lockPath)
          if (Date.now() - stat.mtimeMs < 30_000) {
            await new Promise(r => setTimeout(r, 100 + Math.random() * 500))
            continue
          }
        }

        // Acquire lock
        await this.fs.writeFile(this.lockPath, JSON.stringify({ workerId, timestamp: Date.now() }))

        // Read queue, find unclaimed task
        const queue = await this.readQueue()
        const task = queue.find(t => t.status === 'pending')

        if (task) {
          // Mark as claimed by writing back
          const updated = queue.map(t =>
            t.id === task.id ? { ...t, status: 'in_progress' as const, metadata: { ...t.metadata, workerId } } : t
          )
          await this.writeQueue(updated)
        }

        // Release lock
        try { await this.fs.unlink(this.lockPath) } catch { /* ignore */ }

        return task
      } catch {
        await new Promise(r => setTimeout(r, 100 + Math.random() * 500))
      }
    }
    return undefined
  }

  /**
   * Release a task back to the queue (on worker failure)
   */
  async release(taskId: string): Promise<void> {
    const queue = await this.readQueue()
    const updated = queue.map(t =>
      t.id === taskId ? { ...t, status: 'pending' as const } : t
    )
    await this.writeQueue(updated)
  }

  /**
   * Mark a task as completed
   */
  async complete(taskId: string): Promise<void> {
    const queue = await this.readQueue()
    const updated = queue.map(t =>
      t.id === taskId ? { ...t, status: 'done' as const } : t
    )
    await this.writeQueue(updated)
  }

  /**
   * Initialize queue from task list
   */
  async initialize(tasks: readonly Task[]): Promise<void> {
    await this.fs.mkdir(this.fs.dirname(this.queuePath), { recursive: true })
    await this.writeQueue([...tasks])
  }

  private async readQueue(): Promise<Task[]> {
    try {
      const content = await this.fs.readFile(this.queuePath)
      return JSON.parse(content)
    } catch {
      return []
    }
  }

  private async writeQueue(tasks: Task[]): Promise<void> {
    await this.fs.writeFile(this.queuePath, JSON.stringify(tasks, null, 2))
  }
}
