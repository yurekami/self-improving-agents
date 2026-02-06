import { Command } from 'commander'
import { initCommand } from './commands/init.js'
import { specCommand } from './commands/spec.js'
import { runCommand } from './commands/run.js'
import { statusCommand } from './commands/status.js'
import { pauseCommand } from './commands/pause.js'
import { resumeCommand } from './commands/resume.js'
import { stopCommand } from './commands/stop.js'
import { dashboardCommand } from './commands/dashboard.js'
import { historyCommand } from './commands/history.js'
import { memoryCommand } from './commands/memory.js'

export function createProgram(): Command {
  const program = new Command()
    .name('sia')
    .description('Self-Improving Agents - Continuous AI coding loops')
    .version('0.1.0')

  program.addCommand(initCommand())
  program.addCommand(specCommand())
  program.addCommand(runCommand())
  program.addCommand(statusCommand())
  program.addCommand(pauseCommand())
  program.addCommand(resumeCommand())
  program.addCommand(stopCommand())
  program.addCommand(dashboardCommand())
  program.addCommand(historyCommand())
  program.addCommand(memoryCommand())

  return program
}
