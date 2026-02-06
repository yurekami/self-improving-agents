import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { loadConfig } from '../../config/loader.js'
import { ProgressLog } from '../../memory/progress.js'
import { formatDuration } from '../../utils/time.js'
import * as path from 'node:path'

export function historyCommand(): Command {
  return new Command('history')
    .description('Show iteration history')
    .option('-n, --last <n>', 'Show last N entries', '20')
    .action(async (options) => {
      const fs = createRealFs()
      const cwd = process.cwd()

      try {
        const config = await loadConfig(cwd, fs)
        const progress = new ProgressLog(fs, path.join(cwd, config.progressPath))
        const entries = await progress.readLast(parseInt(options.last))

        if (entries.length === 0) {
          console.log(chalk.dim('No iteration history yet.'))
          return
        }

        console.log(chalk.blue(`Last ${entries.length} iterations:`))
        for (const entry of entries) {
          const icon = entry.status === 'success' ? chalk.green('PASS') : chalk.red('FAIL')
          const cost = `$${entry.tokenUsage.costUsd.toFixed(4)}`
          const duration = formatDuration(entry.durationMs)
          console.log(`  ${icon} ${entry.iterationId} | ${entry.taskId} | ${duration} | ${cost}`)
        }

        const summary = await progress.getSummary()
        console.log(chalk.dim(`\nTotal: ${summary.totalIterations} iterations, $${summary.totalCostUsd.toFixed(4)}`))
      } catch (error) {
        console.error(chalk.red(error instanceof Error ? error.message : String(error)))
        process.exit(1)
      }
    })
}
