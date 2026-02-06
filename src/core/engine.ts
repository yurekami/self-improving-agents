import type {
  Task,
  SiaConfig,
  IterationResult,
  LoopState,
  StopReason,
  LoopMetrics,
} from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { TaskManager } from '../tasks/manager.js'
import { AgentAdapter } from '../agent/adapter.js'
import { TemplateEngine } from '../agent/templates.js'
import { CostTracker } from '../agent/cost-tracker.js'
import { GitManager, buildCommitMessage } from '../git/index.js'
import { ProgressLog } from '../memory/progress.js'
import { AgentsMd } from '../memory/agents-md.js'
import { extractLearningsFromOutput } from '../memory/learnings.js'
import { IterationRunner } from './iteration.js'
import { LoopController } from './controller.js'
import { ShutdownHandler } from './shutdown.js'
import { createStopConditions } from './stop-conditions.js'
import { calculateRetryDelay, sleep } from './retry.js'
import { createEventEmitter, type SiaEventEmitter } from './events.js'

/**
 * The main loop engine -- heart of the self-improving agent system.
 *
 * Orchestrates the full lifecycle:
 *   pick task -> invoke agent -> validate -> commit -> learn -> repeat
 *
 * Supports pause/resume, graceful shutdown, budget tracking,
 * exponential backoff retries, and composable stop conditions.
 */
export class LoopEngine {
  private state: LoopState = 'idle'
  private taskManager: TaskManager
  private iteration = 0
  private idleCount = 0
  private startTime = 0
  private totalDurationMs = 0
  private iterationDurations: readonly number[] = []

  private readonly costTracker: CostTracker
  private readonly events: SiaEventEmitter
  private readonly git: GitManager
  private readonly progress: ProgressLog
  private readonly agentsMd: AgentsMd
  private readonly controller: LoopController
  private readonly shutdown: ShutdownHandler
  private readonly iterationRunner: IterationRunner

  constructor(
    private readonly config: SiaConfig,
    private readonly projectDir: string,
    private readonly fs: FileSystem,
    taskManager: TaskManager,
  ) {
    this.taskManager = taskManager
    this.costTracker = new CostTracker(config.maxBudgetUsd)
    this.events = createEventEmitter()
    this.git = new GitManager(projectDir)
    this.progress = new ProgressLog(fs, fs.join(projectDir, config.progressPath))
    this.agentsMd = new AgentsMd(fs, fs.join(projectDir, config.agentsmdPath))
    this.controller = new LoopController(fs.join(projectDir, '.sia/state.json'), fs)
    this.shutdown = new ShutdownHandler()

    const agent = new AgentAdapter()
    const templateEngine = new TemplateEngine(fs)
    this.iterationRunner = new IterationRunner(
      config, projectDir, fs, agent, templateEngine, this.events,
    )
  }

  /**
   * Get the event emitter for subscribing to loop events.
   */
  getEvents(): SiaEventEmitter {
    return this.events
  }

  /**
   * Get current loop state.
   */
  getState(): LoopState {
    return this.state
  }

  /**
   * Get current loop metrics snapshot.
   */
  getMetrics(): LoopMetrics {
    const progress = this.taskManager.getProgress()
    const durations = this.iterationDurations
    const totalIterationMs = durations.reduce((sum, d) => sum + d, 0)

    return {
      iteration: this.iteration,
      totalTasks: progress.total,
      completedTasks: progress.done,
      failedTasks: progress.failed,
      totalCostUsd: this.costTracker.getTotalCost(),
      totalDurationMs: this.startTime > 0 ? Date.now() - this.startTime : this.totalDurationMs,
      passRate: this.iteration > 0 ? progress.done / this.iteration : 0,
      avgIterationMs: durations.length > 0 ? totalIterationMs / durations.length : 0,
    }
  }

  /**
   * Main loop. Runs until a stop condition is met, shutdown is requested,
   * or a fatal error occurs.
   *
   * Returns the StopReason indicating why the loop exited.
   */
  async run(): Promise<StopReason> {
    this.state = 'running'
    this.shutdown.install()
    this.startTime = Date.now()

    // Write initial controller state
    await this.controller.setState({
      status: 'running',
      startedAt: new Date(this.startTime).toISOString(),
    })

    // Create stop conditions with thunks for mutable state
    const stopConditions = createStopConditions(
      this.config,
      () => this.taskManager,
      this.costTracker,
      () => this.iteration,
      this.startTime,
      () => this.idleCount,
    )

    try {
      while (this.state === 'running') {
        // --- Signal check ---
        if (this.shutdown.isRequested()) {
          this.state = 'stopping'
          break
        }

        // --- Pause check ---
        if (await this.controller.isPaused()) {
          this.state = 'paused'
          this.events.emit('loop:pause', {})
          await this.controller.waitWhilePaused()
          this.state = 'running'
          this.events.emit('loop:resume', {})
          continue
        }

        // --- Stop conditions ---
        for (const condition of stopConditions) {
          if (condition.check()) {
            this.state = 'stopped'
            this.events.emit('loop:stop', { reason: condition.reason })
            await this.updateControllerState('stopped')
            return condition.reason
          }
        }

        // --- External stop request ---
        if (await this.controller.isStopRequested()) {
          this.state = 'stopped'
          this.events.emit('loop:stop', { reason: 'user_stopped' })
          return 'user_stopped'
        }

        // --- Pick next task ---
        const task = this.taskManager.getNextTask()
        if (!task) {
          this.idleCount++
          await sleep(1000)
          continue
        }

        // Reset idle counter when we have work
        this.idleCount = 0
        this.iteration++

        this.events.emit('iteration:start', {
          iteration: this.iteration,
          taskId: task.id,
        })

        // Update controller state with current task
        await this.updateControllerState('running', task.id, this.iteration)

        // Mark task as in_progress
        this.taskManager = this.taskManager.updateTaskStatus(task.id, 'in_progress')

        // --- Run iteration with retry support ---
        const iterationResult = await this.runWithRetries(task)

        if (!iterationResult) continue

        // --- Process result ---
        if (iterationResult.status === 'success') {
          await this.handleSuccess(task, iterationResult)
        } else {
          await this.handleFailure(task, iterationResult)
        }

        // --- Bookkeeping ---
        this.iterationDurations = [...this.iterationDurations, iterationResult.durationMs]
        await this.progress.write(iterationResult)
        await this.taskManager.save(
          this.fs.join(this.projectDir, this.config.prdPath),
          this.fs,
        )
        this.events.emit('metrics:update', { metrics: this.getMetrics() })
      }
    } catch (error) {
      this.state = 'stopped'
      this.events.emit('loop:stop', { reason: 'fatal_error' })
      await this.updateControllerState('stopped')
      return 'fatal_error'
    } finally {
      this.totalDurationMs = Date.now() - this.startTime
      await this.shutdown.cleanup()
      this.shutdown.uninstall()
      this.state = 'stopped'
    }

    await this.updateControllerState('stopped')
    return 'user_stopped'
  }

  /**
   * Run an iteration with exponential backoff retries.
   * Returns the final IterationResult, or undefined if no result was produced.
   */
  private async runWithRetries(task: Task): Promise<IterationResult | undefined> {
    let result: IterationResult | undefined
    let previousErrors: string[] = []
    let attempts = 0
    const maxAttempts = task.maxRetries + 1

    while (attempts < maxAttempts) {
      result = await this.iterationRunner.run(
        task,
        this.iteration,
        previousErrors.length > 0 ? previousErrors : undefined,
      )
      this.costTracker.record(result.tokenUsage)

      if (result.status === 'success') break

      attempts++
      if (attempts < maxAttempts) {
        // Collect error context for the retry prompt
        previousErrors = result.validation.results
          .filter(r => !r.passed)
          .map(r => `${r.name}: ${r.output}`)

        this.taskManager = this.taskManager.updateTaskStatus(
          task.id, 'in_progress', attempts,
        )
        await sleep(calculateRetryDelay(attempts))
        this.iteration++
      }
    }

    return result
  }

  /**
   * Handle a successful iteration: auto-commit, extract learnings, mark done.
   */
  private async handleSuccess(task: Task, result: IterationResult): Promise<void> {
    // Auto-commit if configured
    if (this.config.autoCommit) {
      try {
        const currentTask = this.taskManager.getTask(task.id) ?? task
        await this.git.addAll()
        const message = buildCommitMessage(currentTask, result)
        const hash = await this.git.commit(message)
        this.events.emit('commit', { hash, message })
      } catch {
        // Git commit failure is non-fatal -- continue
      }
    }

    // Extract and persist learnings
    const learnings = result.learnings.length > 0
      ? result.learnings
      : extractLearningsFromOutput(result.agentOutput)

    if (learnings.length > 0) {
      await this.agentsMd.appendLearnings(learnings)
      this.events.emit('memory:update', { learnings: [...learnings] })
    }

    // Mark task as done
    this.taskManager = this.taskManager.updateTaskStatus(task.id, 'done')
    this.events.emit('task:complete', {
      task: this.taskManager.getTask(task.id) ?? task,
      result,
    })
  }

  /**
   * Handle a failed iteration: mark task as failed, emit event.
   */
  private async handleFailure(task: Task, result: IterationResult): Promise<void> {
    this.taskManager = this.taskManager.updateTaskStatus(task.id, 'failed')
    this.events.emit('task:fail', {
      task: this.taskManager.getTask(task.id) ?? task,
      error: 'Validation failed after max retries',
    })
  }

  /**
   * Update the on-disk controller state file.
   */
  private async updateControllerState(
    status: LoopState,
    currentTaskId?: string,
    currentIteration?: number,
  ): Promise<void> {
    try {
      await this.controller.setState({
        status,
        currentTaskId,
        currentIteration,
        startedAt: new Date(this.startTime).toISOString(),
      })
    } catch {
      // State file write failure is non-fatal
    }
  }
}
