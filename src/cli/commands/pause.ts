import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { LoopController } from '../../core/controller.js'
import * as path from 'node:path'

export function pauseCommand(): Command {
  return new Command('pause')
    .description('Pause the running SIA loop')
    .action(async () => {
      const fs = createRealFs()
      const controller = new LoopController(path.join(process.cwd(), '.sia/state.json'), fs)
      await controller.setState({ status: 'paused', pausedAt: new Date().toISOString() })
      console.log(chalk.yellow('Loop paused. Use "sia resume" to continue.'))
    })
}
