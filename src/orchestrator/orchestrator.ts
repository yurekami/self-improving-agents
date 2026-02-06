import type { SiaConfig } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { TaskManager } from '../tasks/manager.js'
import { TaskQueue } from './task-queue.js'
import { FileOwnership } from './file-ownership.js'
import { Worker } from './worker.js'

/**
 * Main coordinator for parallel multi-agent execution.
 * Spawns workers that claim tasks from a shared queue.
 */
export class Orchestrator {
  private readonly workers: Worker[] = []
  private readonly fileOwnership = new FileOwnership()

  constructor(
    private readonly config: SiaConfig,
    private readonly projectDir: string,
    private readonly fs: FileSystem,
  ) {}

  async run(taskManager: TaskManager): Promise<void> {
    const queue = new TaskQueue(this.fs, this.projectDir)
    await queue.initialize(taskManager.getAllTasks())

    const workerCount = Math.min(
      this.config.parallel.maxWorkers,
      taskManager.getProgress().pending,
    )

    // Spawn workers
    const workerPromises: Promise<void>[] = []

    for (let i = 0; i < workerCount; i++) {
      const worker = new Worker({
        workerId: `worker-${i}`,
        config: this.config,
        projectDir: this.projectDir,
        fs: this.fs,
        queue,
      })
      this.workers.push(worker)
      workerPromises.push(worker.start())
    }

    // Wait for all workers to finish
    await Promise.allSettled(workerPromises)
  }

  stop(): void {
    for (const worker of this.workers) {
      worker.stop()
    }
  }
}
