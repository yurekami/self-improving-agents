import { Command } from 'commander'
import chalk from 'chalk'
import ora from 'ora'
import { createRealFs } from '../../fs/real.js'
import { loadConfig } from '../../config/loader.js'
import * as path from 'node:path'

export function specCommand(): Command {
  return new Command('spec')
    .description('Generate tasks from a specification')
    .argument('<input>', 'Spec file path or description string')
    .action(async (input: string) => {
      const fs = createRealFs()
      const cwd = process.cwd()
      const spinner = ora('Generating tasks from spec...').start()

      try {
        const config = await loadConfig(cwd, fs)

        // Read spec from file or use as description
        let specContent: string
        if (await fs.exists(path.resolve(cwd, input))) {
          specContent = await fs.readFile(path.resolve(cwd, input))
        } else {
          specContent = input
        }

        // For now, create a basic PRD structure (full generation needs agent adapter)
        const prd = {
          name: path.basename(cwd),
          description: specContent.slice(0, 200),
          tasks: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        await fs.mkdir(path.dirname(path.join(cwd, config.prdPath)), { recursive: true })
        await fs.writeFile(path.join(cwd, config.prdPath), JSON.stringify(prd, null, 2))

        spinner.succeed(`PRD written to ${config.prdPath}`)
        console.log(chalk.yellow('Note: Full task generation requires the agent adapter.'))
        console.log(chalk.dim('Edit the PRD manually or re-run when agent is configured.'))
      } catch (error) {
        spinner.fail('Failed to generate tasks')
        console.error(chalk.red(error instanceof Error ? error.message : String(error)))
        process.exit(1)
      }
    })
}
