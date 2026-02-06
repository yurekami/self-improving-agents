import type { Task, SiaConfig } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { AgentsMd } from './agents-md.js'
import { ProgressLog } from './progress.js'
import { estimateTokens } from '../utils/tokens.js'

export class ContextBuilder {
  constructor(
    private readonly fs: FileSystem,
    private readonly config: SiaConfig,
    private readonly projectDir: string,
  ) {}

  /**
   * Build context string for a task
   * Includes: AGENTS.md content, recent progress, task info, previous errors
   */
  async build(
    task: Task,
    previousErrors?: readonly string[],
  ): Promise<string> {
    const parts: string[] = []
    const maxTokens = 8000 // Context budget

    // 1. Add AGENTS.md content (if exists)
    const agentsMd = new AgentsMd(
      this.fs,
      this.fs.join(this.projectDir, this.config.agentsmdPath),
    )
    if (await agentsMd.exists()) {
      const content = await agentsMd.read()
      parts.push(`## Project Knowledge (AGENTS.md)\n\n${content}`)
    }

    // 2. Add recent progress (last 5 iterations)
    const progress = new ProgressLog(
      this.fs,
      this.fs.join(this.projectDir, this.config.progressPath),
    )
    try {
      const recent = await progress.readLast(5)
      if (recent.length > 0) {
        const summaries = recent.map(
          (r) =>
            `- [${r.status}] ${r.taskId}: ${r.filesChanged.length} files changed`,
        )
        parts.push(`## Recent Progress\n\n${summaries.join('\n')}`)
      }
    } catch {
      // No progress yet, skip
    }

    // 3. Add previous errors if retrying
    if (previousErrors && previousErrors.length > 0) {
      parts.push(
        `## Previous Errors (Fix These)\n\n${previousErrors.join('\n\n')}`,
      )
    }

    // 4. Trim to budget - remove oldest sections if over budget
    let context = parts.join('\n\n---\n\n')
    while (estimateTokens(context) > maxTokens && parts.length > 1) {
      parts.shift() // Remove oldest section
      context = parts.join('\n\n---\n\n')
    }

    return context
  }
}
