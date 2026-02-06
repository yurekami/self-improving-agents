import type { Task, TaskStatus, PRD } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { prdSchema } from './schema.js'
import { topologicalSort, getReadyTasks } from './graph.js'
import { SiaError } from '../core/errors.js'

export class TaskManager {
  private readonly prd: PRD

  constructor(prd: PRD) {
    this.prd = prd
  }

  /**
   * Load PRD from file and create TaskManager
   */
  static async load(prdPath: string, fs: FileSystem): Promise<TaskManager> {
    try {
      const content = await fs.readFile(prdPath)
      const data = JSON.parse(content)
      const validated = prdSchema.parse(data)
      return new TaskManager(validated)
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new SiaError('PRD_INVALID', `Invalid JSON in PRD file: ${prdPath}`, false, error)
      }
      if (error instanceof Error && error.name === 'ZodError') {
        throw new SiaError('PRD_INVALID', `PRD validation failed: ${prdPath}`, false, error)
      }
      throw new SiaError('CONFIG_NOT_FOUND', `Failed to load PRD: ${prdPath}`, false, error instanceof Error ? error : undefined)
    }
  }

  /**
   * Save PRD to file
   */
  async save(prdPath: string, fs: FileSystem): Promise<void> {
    try {
      const content = JSON.stringify(this.prd, null, 2)
      await fs.writeFile(prdPath, content)
    } catch (error) {
      throw new SiaError('CONFIG_INVALID', `Failed to save PRD: ${prdPath}`, false, error instanceof Error ? error : undefined)
    }
  }

  /**
   * Get next task to execute (first ready task by priority)
   */
  getNextTask(): Task | undefined {
    const ready = this.getReadyTasks()
    return ready[0]
  }

  /**
   * Get all ready tasks (topologically sorted, all deps done)
   */
  getReadyTasks(): readonly Task[] {
    return getReadyTasks(this.prd.tasks)
  }

  /**
   * Update task status (immutable - returns new TaskManager)
   */
  updateTaskStatus(taskId: string, status: TaskStatus, retries?: number): TaskManager {
    const taskIndex = this.prd.tasks.findIndex(t => t.id === taskId)
    if (taskIndex === -1) {
      throw new SiaError('PRD_INVALID', `Task not found: ${taskId}`)
    }

    const oldTask = this.prd.tasks[taskIndex]
    const updatedTask: Task = {
      ...oldTask,
      status,
      retries: retries !== undefined ? retries : oldTask.retries,
    }

    const updatedTasks = [
      ...this.prd.tasks.slice(0, taskIndex),
      updatedTask,
      ...this.prd.tasks.slice(taskIndex + 1),
    ]

    const updatedPRD: PRD = {
      ...this.prd,
      tasks: updatedTasks,
      updatedAt: new Date().toISOString(),
    }

    return new TaskManager(updatedPRD)
  }

  /**
   * Get task by ID
   */
  getTask(taskId: string): Task | undefined {
    return this.prd.tasks.find(t => t.id === taskId)
  }

  /**
   * Get all tasks
   */
  getAllTasks(): readonly Task[] {
    return this.prd.tasks
  }

  /**
   * Get progress summary
   */
  getProgress(): {
    total: number
    done: number
    failed: number
    pending: number
    inProgress: number
  } {
    const total = this.prd.tasks.length
    const done = this.prd.tasks.filter(t => t.status === 'done').length
    const failed = this.prd.tasks.filter(t => t.status === 'failed').length
    const pending = this.prd.tasks.filter(t => t.status === 'pending').length
    const inProgress = this.prd.tasks.filter(t => t.status === 'in_progress').length

    return {
      total,
      done,
      failed,
      pending,
      inProgress,
    }
  }

  /**
   * Validate dependency graph (no cycles)
   */
  validateGraph(): { valid: boolean; cycleNodes: readonly string[] } {
    const result = topologicalSort(this.prd.tasks)
    return {
      valid: !result.hasCycle,
      cycleNodes: result.cycleNodes,
    }
  }

  /**
   * Get the PRD
   */
  getPRD(): PRD {
    return this.prd
  }
}
