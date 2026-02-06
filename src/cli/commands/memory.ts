import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { loadConfig } from '../../config/loader.js'
import { AgentsMd } from '../../memory/agents-md.js'
import { summarizeProgress } from '../../memory/summarizer.js'
import * as path from 'node:path'

export function memoryCommand(): Command {
  const cmd = new Command('memory')
    .description('Manage AGENTS.md and memory')

  cmd.command('show')
    .description('Show AGENTS.md content')
    .action(async () => {
      const fs = createRealFs()
      const cwd = process.cwd()
      const config = await loadConfig(cwd, fs)
      const agentsMd = new AgentsMd(fs, path.join(cwd, config.agentsmdPath))

      if (await agentsMd.exists()) {
        const content = await agentsMd.read()
        console.log(content)
      } else {
        console.log(chalk.dim('No AGENTS.md found.'))
      }
    })

  cmd.command('prune')
    .description('Prune old memory entries')
    .option('-n, --keep <n>', 'Keep last N entries per section', '50')
    .action(async (options) => {
      const fs = createRealFs()
      const cwd = process.cwd()
      const config = await loadConfig(cwd, fs)

      const agentsMd = new AgentsMd(fs, path.join(cwd, config.agentsmdPath))
      await agentsMd.prune(parseInt(options.keep))

      await summarizeProgress(path.join(cwd, config.progressPath), 50000, fs)

      console.log(chalk.green('Memory pruned.'))
    })

  cmd.command('export')
    .description('Export memory to JSON')
    .action(async () => {
      const fs = createRealFs()
      const cwd = process.cwd()
      const config = await loadConfig(cwd, fs)

      const agentsMd = new AgentsMd(fs, path.join(cwd, config.agentsmdPath))
      const content = await agentsMd.exists() ? await agentsMd.read() : ''

      console.log(JSON.stringify({ agentsMd: content }, null, 2))
    })

  return cmd
}
