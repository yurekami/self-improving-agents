import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { loadConfig } from '../../config/loader.js'
import { TaskManager } from '../../tasks/manager.js'
import { LoopController } from '../../core/controller.js'
import * as path from 'node:path'

export function statusCommand(): Command {
  return new Command('status')
    .description('Show current SIA status')
    .action(async () => {
      const fs = createRealFs()
      const cwd = process.cwd()

      try {
        const config = await loadConfig(cwd, fs)
        const prdPath = path.join(cwd, config.prdPath)
        const taskManager = await TaskManager.load(prdPath, fs)
        const controller = new LoopController(path.join(cwd, '.sia/state.json'), fs)

        const state = await controller.getState()
        const progress = taskManager.getProgress()

        console.log(chalk.blue('SIA Status'))
        console.log(`  State: ${state.status}`)
        console.log(`  Tasks: ${progress.done}/${progress.total} done, ${progress.failed} failed, ${progress.pending} pending`)

        if (state.currentIteration) console.log(`  Iteration: ${state.currentIteration}`)

        console.log()
        for (const task of taskManager.getAllTasks()) {
          const icon = task.status === 'done' ? chalk.green('done') :
                       task.status === 'failed' ? chalk.red('fail') :
                       task.status === 'in_progress' ? chalk.yellow('work') :
                       chalk.dim('wait')
          console.log(`  [${icon}] ${task.id}: ${task.title}`)
        }
      } catch (error) {
        console.error(chalk.red(error instanceof Error ? error.message : String(error)))
        process.exit(1)
      }
    })
}
