import * as path from 'node:path'
import type { SiaConfig } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { SiaError } from '../core/errors.js'
import { siaConfigSchema } from './schema.js'

/**
 * Config file names to search for
 */
const CONFIG_FILE_NAMES = ['.sia.json', '.sia/config.json']

/**
 * Load and validate SIA configuration from project directory
 *
 * @param projectDir - Project root directory
 * @param fs - File system implementation
 * @returns Validated configuration with defaults applied
 * @throws {SiaError} CONFIG_NOT_FOUND if no config file found
 * @throws {SiaError} CONFIG_INVALID if config validation fails
 */
export async function loadConfig(projectDir: string, fs: FileSystem): Promise<SiaConfig> {
  // Search for config file
  let configPath: string | undefined
  let configContent: string | undefined

  for (const fileName of CONFIG_FILE_NAMES) {
    const filePath = path.join(projectDir, fileName)
    try {
      configContent = await fs.readFile(filePath)
      configPath = filePath
      break
    } catch {
      // File doesn't exist, try next
      continue
    }
  }

  if (!configPath || !configContent) {
    throw new SiaError(
      'CONFIG_NOT_FOUND',
      `No configuration file found in ${projectDir}. Expected one of: ${CONFIG_FILE_NAMES.join(', ')}`
    )
  }

  // Parse JSON
  let rawConfig: unknown
  try {
    rawConfig = JSON.parse(configContent)
  } catch (error) {
    throw new SiaError(
      'CONFIG_INVALID',
      `Failed to parse configuration file ${configPath}: ${error instanceof Error ? error.message : String(error)}`
    )
  }

  // Validate with Zod schema (applies defaults automatically)
  const parseResult = siaConfigSchema.safeParse(rawConfig)

  if (!parseResult.success) {
    const errorMessages = parseResult.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')

    throw new SiaError(
      'CONFIG_INVALID',
      `Configuration validation failed for ${configPath}:\n${errorMessages}`
    )
  }

  return parseResult.data
}
