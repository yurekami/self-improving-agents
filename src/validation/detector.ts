import type { FileSystem } from '../fs/types.js'
import type { ValidationCommandConfig } from '../types.js'

/**
 * Auto-detect test/lint/typecheck/build tools from project files
 */
export async function detectValidationCommands(
  projectDir: string,
  fs: FileSystem,
): Promise<readonly ValidationCommandConfig[]> {
  const commands: ValidationCommandConfig[] = []

  // Check for tsconfig.json -> typecheck
  if (await fs.exists(fs.join(projectDir, 'tsconfig.json'))) {
    commands.push({
      name: 'TypeScript',
      command: 'npx tsc --noEmit',
      type: 'typecheck',
      optional: false,
    })
  }

  // Check package.json for test scripts and frameworks
  try {
    const pkgJsonPath = fs.join(projectDir, 'package.json')
    const pkgJsonContent = await fs.readFile(pkgJsonPath)
    const pkgJson = JSON.parse(pkgJsonContent)
    const scripts = pkgJson.scripts ?? {}
    const devDeps = { ...pkgJson.devDependencies, ...pkgJson.dependencies }

    // Test runner detection
    if (devDeps?.vitest) {
      commands.push({
        name: 'Tests',
        command: 'npx vitest run',
        type: 'test',
        optional: false,
      })
    } else if (devDeps?.jest) {
      commands.push({
        name: 'Tests',
        command: 'npx jest --passWithNoTests',
        type: 'test',
        optional: false,
      })
    } else if (scripts.test && scripts.test !== 'echo "Error: no test specified" && exit 1') {
      commands.push({
        name: 'Tests',
        command: 'npm test -- --run',
        type: 'test',
        optional: false,
      })
    }

    // Linter detection
    if (devDeps?.eslint) {
      commands.push({
        name: 'Lint',
        command: 'npx eslint src',
        type: 'lint',
        optional: true,
      })
    } else if (devDeps?.biome || devDeps?.['@biomejs/biome']) {
      commands.push({
        name: 'Lint',
        command: 'npx biome check src',
        type: 'lint',
        optional: true,
      })
    }

    // Build detection
    if (scripts.build) {
      commands.push({
        name: 'Build',
        command: 'npm run build',
        type: 'build',
        optional: true,
      })
    }
  } catch {
    /* no package.json or parse error */
  }

  return commands
}
