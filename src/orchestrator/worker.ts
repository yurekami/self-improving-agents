import type { SiaConfig, Task } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { LoopEngine } from '../core/engine.js'
import { TaskManager } from '../tasks/manager.js'
import type { TaskQueue } from './task-queue.js'

export interface WorkerOptions {
  readonly workerId: string
  readonly config: SiaConfig
  readonly projectDir: string
  readonly fs: FileSystem
  readonly queue: TaskQueue
}

/**
 * Worker loop - continuously claims and executes tasks from the queue
 */
export class Worker {
  private running = false

  constructor(private readonly options: WorkerOptions) {}

  async start(): Promise<void> {
    this.running = true

    while (this.running) {
      // Claim next task from queue
      const task = await this.options.queue.claim(this.options.workerId)

      if (!task) {
        // No tasks available, wait and check again
        await new Promise(r => setTimeout(r, 2000))
        continue
      }

      try {
        // Create a mini-PRD with just this task
        const prd = {
          name: `worker-${this.options.workerId}`,
          description: `Single task execution: ${task.title}`,
          tasks: [task],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        const taskManager = new TaskManager(prd)
        const engine = new LoopEngine(
          { ...this.options.config, maxIterations: this.options.config.retryLimit + 1 },
          this.options.projectDir,
          this.options.fs,
          taskManager,
        )

        await engine.run()

        // Check result and update queue
        const finalTask = taskManager.getTask(task.id)
        if (finalTask?.status === 'done') {
          await this.options.queue.complete(task.id)
        } else {
          await this.options.queue.release(task.id)
        }
      } catch {
        // Release task on error
        await this.options.queue.release(task.id)
      }
    }
  }

  stop(): void {
    this.running = false
  }
}
