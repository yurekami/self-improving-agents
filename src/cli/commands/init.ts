import { Command } from 'commander'
import chalk from 'chalk'
import { createRealFs } from '../../fs/real.js'
import { DEFAULT_CONFIG } from '../../config/defaults.js'
import * as path from 'node:path'

export function initCommand(): Command {
  return new Command('init')
    .description('Initialize SIA in the current project')
    .action(async () => {
      const fs = createRealFs()
      const cwd = process.cwd()

      // Create .sia directory
      await fs.mkdir(path.join(cwd, '.sia'), { recursive: true })
      await fs.mkdir(path.join(cwd, '.sia', 'templates'), { recursive: true })

      // Write default config
      const configPath = path.join(cwd, '.sia.json')
      if (!(await fs.exists(configPath))) {
        await fs.writeFile(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2))
        console.log(chalk.green('Created .sia.json'))
      } else {
        console.log(chalk.yellow('.sia.json already exists'))
      }

      // Add .sia/ to .gitignore if not already there
      const gitignorePath = path.join(cwd, '.gitignore')
      try {
        const content = await fs.readFile(gitignorePath)
        if (!content.includes('.sia/')) {
          await fs.appendFile(gitignorePath, '\n.sia/\n')
          console.log(chalk.green('Added .sia/ to .gitignore'))
        }
      } catch {
        await fs.writeFile(gitignorePath, '.sia/\n')
        console.log(chalk.green('Created .gitignore with .sia/'))
      }

      console.log(chalk.green('\nSIA initialized! Next steps:'))
      console.log('  sia spec <file-or-description>  - Generate tasks from a spec')
      console.log('  sia run                          - Start the loop')
    })
}
