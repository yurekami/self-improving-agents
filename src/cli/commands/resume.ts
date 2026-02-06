import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { LoopController } from '../../core/controller.js'
import * as path from 'node:path'

export function resumeCommand(): Command {
  return new Command('resume')
    .description('Resume a paused SIA loop')
    .action(async () => {
      const fs = createRealFs()
      const controller = new LoopController(path.join(process.cwd(), '.sia/state.json'), fs)
      await controller.setState({ status: 'running' })
      console.log(chalk.green('Loop resumed.'))
    })
}
