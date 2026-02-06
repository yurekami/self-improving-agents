import { Command } from 'commander'
import chalk from 'chalk'

export function dashboardCommand(): Command {
  return new Command('dashboard')
    .description('Launch the terminal dashboard')
    .action(async () => {
      console.log(chalk.yellow('Dashboard not yet available. Use "sia status" to check progress.'))
      console.log(chalk.dim('The Ink-based dashboard will be available in a future release.'))
    })
}
