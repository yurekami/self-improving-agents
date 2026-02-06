import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { loadConfig } from '../../config/loader.js'
import { TaskManager } from '../../tasks/manager.js'
import { LoopEngine } from '../../core/engine.js'
import { GitManager } from '../../git/manager.js'
import * as path from 'node:path'

export function runCommand(): Command {
  return new Command('run')
    .description('Start the SIA loop')
    .option('--max-iterations <n>', 'Maximum iterations', parseInt)
    .option('--max-budget <n>', 'Maximum budget in USD', parseFloat)
    .option('--model <model>', 'Claude model to use')
    .option('--no-commit', 'Disable auto-commit')
    .option('--filter <pattern>', 'Only run tasks matching pattern')
    .action(async (options) => {
      const fs = createRealFs()
      const cwd = process.cwd()

      try {
        const baseConfig = await loadConfig(cwd, fs)

        // Override config with CLI options (immutable -- create new config)
        const config = {
          ...baseConfig,
          ...(options.maxIterations !== undefined ? { maxIterations: options.maxIterations } : {}),
          ...(options.maxBudget !== undefined ? { maxBudgetUsd: options.maxBudget } : {}),
          ...(options.model !== undefined ? { claudeModel: options.model } : {}),
          ...(options.commit === false ? { autoCommit: false } : {}),
        }

        // Load tasks
        const prdPath = path.join(cwd, config.prdPath)
        const taskManager = await TaskManager.load(prdPath, fs)

        // Validate graph
        const graphResult = taskManager.validateGraph()
        if (!graphResult.valid) {
          console.error(chalk.red('Dependency cycle detected:'), graphResult.cycleNodes.join(', '))
          process.exit(1)
        }

        const progress = taskManager.getProgress()
        console.log(chalk.blue(`Starting SIA loop: ${progress.total} tasks, model: ${config.claudeModel}`))

        // Create branch
        if (config.branch) {
          const git = new GitManager(cwd)
          try {
            await git.createBranch(config.branch)
            console.log(chalk.dim(`Created branch: ${config.branch}`))
          } catch {
            console.log(chalk.dim(`Using existing branch`))
          }
        }

        // Start engine
        const engine = new LoopEngine(config, cwd, fs, taskManager)

        // Subscribe to events for CLI output
        const events = engine.getEvents()
        events.on('iteration:start', (data) => {
          console.log(chalk.blue(`\nIteration ${data.iteration}: ${data.taskId}`))
        })
        events.on('task:complete', (data) => {
          console.log(chalk.green(`  Task completed: ${data.task.title}`))
        })
        events.on('task:fail', (data) => {
          console.log(chalk.red(`  Task failed: ${data.task.title} - ${data.error}`))
        })
        events.on('commit', (data) => {
          console.log(chalk.dim(`  Committed: ${data.hash.slice(0, 7)}`))
        })
        events.on('loop:stop', (data) => {
          console.log(chalk.yellow(`\nLoop stopped: ${data.reason}`))
        })

        const reason = await engine.run()

        console.log(chalk.blue('\nFinal metrics:'))
        const metrics = engine.getMetrics()
        console.log(`  Tasks: ${metrics.completedTasks}/${metrics.totalTasks} completed`)
        console.log(`  Cost: $${metrics.totalCostUsd.toFixed(4)}`)
        console.log(`  Iterations: ${metrics.iteration}`)
      } catch (error) {
        console.error(chalk.red(error instanceof Error ? error.message : String(error)))
        process.exit(1)
      }
    })
}
