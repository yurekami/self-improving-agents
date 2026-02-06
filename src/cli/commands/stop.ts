import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { LoopController } from '../../core/controller.js'
import * as path from 'node:path'

export function stopCommand(): Command {
  return new Command('stop')
    .description('Stop the SIA loop gracefully')
    .action(async () => {
      const fs = createRealFs()
      const controller = new LoopController(path.join(process.cwd(), '.sia/state.json'), fs)
      await controller.setState({ status: 'stopped' })
      console.log(chalk.red('Stop requested. Loop will finish current iteration and exit.'))
    })
}
