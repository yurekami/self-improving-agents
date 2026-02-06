import type { PRD } from '../types.js'
import type { FileSystem } from '../fs/types.js'

/**
 * Generate tasks from a specification file or description
 * Uses Claude (opus model) with --json-schema to decompose specs
 *
 * TODO: Implement when agent adapter is available
 */
export async function generateTasksFromSpec(
  specInput: string,
  projectDir: string,
  fs: FileSystem,
): Promise<PRD> {
  // Placeholder for future implementation
  throw new Error('Task generation not yet implemented')
}
